import fs from 'node:fs';
import path from 'node:path';
import type { Reporter, FullConfig, FullResult, Suite, TestCase, TestResult } from '@playwright/test/reporter';
import { projectRoot, results, html, evidence as evidenceRoot, latestRun, screenshots as screenshotRoot } from '../config/project-paths.cjs';
const { writeAttemptEvidence } = require('./execution-evidence.cjs') as {
  writeAttemptEvidence: (options: { root: string; directory: string; screenshotDirectory: string; id: string; runId: string; title: string;
    expectedStatus: string; caseResult: string; result: TestResult; source: string;
    annotations: { type: string; description?: string }[] }) => {
      screenshots: { file: string }[]; log: string; issues: string[];
    };
};

type Attempt = {
  playwrightStatus: string; retry: number; durationMs: number; videos: string[];
  annotations: { type: string; description?: string }[]; errors: (string | undefined)[];
  screenshots?: string[]; log?: string;
};
type CaseRecord = { id: string; title: string; result: string; flaky: boolean; attempts: Attempt[] };
type Outcome = 'passed' | 'website-defect' | 'blocked-by-website-defect' | 'script-or-environment'
  | 'cleanup-failure' | 'needs-review' | 'not-run';
type Assessment = { id: string; outcome: Outcome; detail: string; cleanupIssues: string[] };

const caseId = (test: TestCase) => test.title.match(/\b(?:CAN|AST|MTG)-V2-\d{2}\b/)?.[0];
const firstLine = (message: string) => message.replace(/\u001b\[[\d;]*m/g, '').trim().split(/\r?\n/, 1)[0];

function assess(id: string, result: TestResult): Assessment {
  const annotations = result.annotations.filter(a => a.description);
  const errors = result.errors.map(e => e.message || e.value || '').filter(Boolean);
  const [detail = ''] = errors.map(firstLine);
  const cleanupIssues = annotations.filter(a => a.type === 'cleanup-failure').map(a => a.description!);
  const row = { id, detail, cleanupIssues };
  if (result.status === 'passed') return { ...row, outcome: 'passed' };
  const verified = annotations.find(a => a.type === 'website-defect' || a.type === 'blocked-by-website-defect');
  if (verified) return { ...row, outcome: verified.type as Outcome, detail: verified.description! };
  if (result.status === 'skipped') {
    return { ...row, outcome: 'not-run', detail: annotations.find(a => a.type === 'skip')?.description || 'Ca được bỏ qua.' };
  }
  if (errors.length && errors.every(error => /(?:^|Error: )Cleanup failed for \d+ owned resource/.test(error))) {
    return { ...row, outcome: 'cleanup-failure' };
  }
  const executionError = /timeout|element\(s\) not found|is interrupted by another navigation|net::ERR_|ECONN|socket hang up|worker process exited unexpectedly|Target page, context or browser has been closed/i;
  if (result.status === 'timedOut' || result.status === 'interrupted' || errors.some(error => executionError.test(error)
    && !/Expected (?:substring|pattern|string|checked|value)|Expected: (?!visible|enabled|attached|hidden)/i.test(error))) {
    return { ...row, outcome: 'script-or-environment', detail: errors[0]
      ?.replace(/\u001b\[[\d;]*m/g, '').split(/\r?\n/).filter(line => line.trim()).slice(0, 3).join(' | ') || detail };
  }
  return { ...row, outcome: 'needs-review' };
}

export default class CaseReporter implements Reporter {
  private results = new Map<string, CaseRecord>();
  private assessments = new Map<string, Assessment>();
  private planned: string[] = [];
  private setupIssues: string[] = [];
  private outputDir = '';
  private videoProblems: string[] = [];
  private evidenceProblems: string[] = [];
  onBegin(config: FullConfig, suite: Suite): void {
    this.outputDir = config.projects.find(p => p.name === 'nam')?.outputDir
      ?? path.join(projectRoot, results, process.env.RUN_ID!);
    this.planned = [...new Set(suite.allTests().map(caseId).filter((id): id is string => Boolean(id)))];
  }
  onTestEnd(test: TestCase, result: TestResult): void {
    const id = caseId(test);
    if (!id) {
      if (test.parent.project()?.name === 'setup' && !['passed', 'skipped'].includes(result.status)) {
        this.setupIssues.push(`${test.title}: ${firstLine(result.errors[0]?.message || result.status)}`);
      }
      return;
    }
    this.assessments.set(id, assess(id, result));
    const annotations = result.annotations.filter(a => /skip|cleanup|case-id|website-defect/.test(a.type));
    const blocked = annotations.some(a => a.description?.startsWith('Blocked:'));
    const status = result.status === 'skipped' ? (blocked ? 'Blocked' : 'Untested') : result.status === 'passed' ? 'Passed' : 'Failed';
    const videos: string[] = [];
    const videoDir = path.join(this.outputDir, 'videos');
    fs.mkdirSync(videoDir, { recursive: true });
    for (const [index, attachment] of result.attachments.filter(a => a.contentType.startsWith('video/')).entries()) {
      if (!attachment.path || !fs.existsSync(attachment.path)) continue;
      const target = path.join(videoDir, `${id}-retry${result.retry}-${index + 1}.webm`);
      fs.copyFileSync(attachment.path, target);
      videos.push(path.relative(projectRoot, target));
    }
    if (process.env.GROUP12_VIDEO !== 'off' && result.status !== 'skipped' && videos.length === 0) {
      this.videoProblems.push(`${id} retry ${result.retry}: no video attachment`);
    }
    let screenshots: string[] = [];
    let log: string | undefined;
    const runId = path.basename(this.outputDir);
    try {
      const evidence = writeAttemptEvidence({ root: projectRoot,
        directory: path.join(projectRoot, evidenceRoot, 'runs', runId),
        screenshotDirectory: path.join(projectRoot, screenshotRoot, 'runs', runId), id, runId, title: test.title,
        expectedStatus: test.expectedStatus, caseResult: status, result, annotations,
        source: `${results}/${runId}/playwright-results.json (Playwright Reporter.onTestEnd)` });
      screenshots = evidence.screenshots.map(image => image.file);
      log = evidence.log;
      this.evidenceProblems.push(...evidence.issues.map(issue => `${id} retry ${result.retry}: ${issue}`));
      if (result.status !== 'skipped' && screenshots.length === 0)
        this.evidenceProblems.push(`${id} retry ${result.retry}: no screenshot attachment`);
    } catch (error) { this.evidenceProblems.push(`${id} retry ${result.retry}: ${String(error)}`); }
    const previous = this.results.get(id);
    const attempts: Attempt[] = [...(previous?.attempts || []), { playwrightStatus: result.status, retry: result.retry,
      durationMs: result.duration, videos, screenshots, log, annotations, errors: result.errors.map(e => e.message) }];
    this.results.set(id, { id, title: test.title, result: status,
      flaky: status === 'Passed' && attempts.some(a => a.playwrightStatus !== 'passed'), attempts });
  }
  async onEnd(result: FullResult): Promise<{ status: 'failed' } | undefined> {
    if (this.assessments.size || this.setupIssues.length) {
      const assessments: Assessment[] = this.planned.map(id => this.assessments.get(id) ?? {
        id, outcome: 'not-run', detail: 'Không có kết quả của Playwright.', cleanupIssues: [],
      });
      const counts = assessments.reduce<Partial<Record<Outcome, number>>>((total, row) => {
        total[row.outcome] = (total[row.outcome] || 0) + 1;
        return total;
      }, {});
      fs.mkdirSync(this.outputDir, { recursive: true });
      fs.writeFileSync(path.join(this.outputDir, 'assessment.json'),
        JSON.stringify({ runId: process.env.RUN_ID, counts, setupIssues: this.setupIssues, cases: assessments }, null, 2));
      console.log(`Phân loại ${assessments.length} ca: ${JSON.stringify(counts)}`);
    }
    if (this.results.size === 0) return;
    fs.mkdirSync(this.outputDir, { recursive: true });
    const catalogFile = path.join(projectRoot, 'test-data/23130197_DangHoaiNam/test-case-catalog.json');
    const catalog: { id: string; title: string }[] = fs.existsSync(catalogFile) ? JSON.parse(fs.readFileSync(catalogFile, 'utf8')) : [];
    const cases = catalog.map(source => ({ source, ...(this.results.get(source.id) || { id: source.id, title: source.title, result: 'Untested', flaky: false, attempts: [] }) }));
    const counts = cases.reduce<Record<string, number>>((totals, item) => { totals[item.result] = (totals[item.result] || 0) + 1; return totals; }, {});
    const summaryFile = path.join(this.outputDir, 'case-summary.json');
    const summary = { generatedAt: new Date().toISOString(), runId: process.env.RUN_ID,
      overall: this.videoProblems.length || this.evidenceProblems.length ? 'failed' : result.status,
      counts, videoProblems: this.videoProblems, evidenceProblems: this.evidenceProblems, cases };
    fs.writeFileSync(summaryFile, JSON.stringify(summary, null, 2));
    fs.writeFileSync(path.join(projectRoot, latestRun), JSON.stringify({
      runId: process.env.RUN_ID, summary: path.relative(projectRoot, summaryFile),
      htmlReport: `${html}/${process.env.RUN_ID}`, videos: path.relative(projectRoot, path.join(this.outputDir, 'videos')),
      evidence: `${evidenceRoot}/runs/${path.basename(this.outputDir)}`,
    }, null, 2));
    if (this.videoProblems.length) { console.error('Video requirement failed:', this.videoProblems.join('; ')); return { status: 'failed' }; }
    if (this.evidenceProblems.length) { console.error('Execution evidence requirement failed:', this.evidenceProblems.join('; ')); return { status: 'failed' }; }
  }
}
