import fs from 'node:fs';
import path from 'node:path';
import type { Reporter, Suite, TestCase, TestResult } from '@playwright/test/reporter';
import type { Assessment } from './assessment';

type Outcome = Assessment | 'script-or-environment' | 'not-run';
type Row = {
  id: string;
  outcome: Outcome;
  runnerStatus: TestResult['status'];
  detail: string;
  runIssues: string[];
};

const caseId = (title: string) => title.match(/\bDEF-(?:CAN|AST|MTG)-\d{3}\b/)?.[0];
const brief = (message: string) => message.replace(/\x1b\[[\d;]*m/g, '').split(/\r?\n/).find(line => line.trim())?.trim() || '';

export default class AssessmentReporter implements Reporter {
  private planned: TestCase[] = [];
  private results = new Map<string, Row>();
  private setupIssues: string[] = [];

  constructor(private readonly options: { outputFile: string }) {}

  onBegin(_config: unknown, suite: Suite): void {
    this.planned = suite.allTests().filter(test => caseId(test.title));
  }

  onTestEnd(test: TestCase, result: TestResult): void {
    const id = caseId(test.title);
    const errors = result.errors.map(error => brief(error.message || error.value || '')).filter(Boolean);
    if (!id) {
      if (result.status !== 'passed' && result.status !== 'skipped') {
        this.setupIssues.push(...(errors.length ? errors : [test.title + ': ' + result.status]));
      }
      return;
    }
    const declared = result.annotations.find(note => note.type === 'defect-assessment')?.description as Assessment | undefined;
    const detail = result.annotations.find(note => note.type === 'defect-summary')?.description;
    const issues = result.annotations
      .filter(note => ['cleanup-failure', 'evidence-error'].includes(note.type))
      .map(note => note.type + (note.description ? ': ' + brief(note.description) : ''));
    const outcome = declared || (result.status === 'skipped' ? 'not-run' : 'script-or-environment');
    const runnerErrors = errors.filter(error => !/^(?:Error: )?Website: /.test(error));
    const runIssues = [...new Set([...issues, ...runnerErrors])];
    this.results.set(test.id, { id, outcome, runnerStatus: result.status,
      detail: detail || runIssues[0] || (outcome === 'not-run' ? 'Ca không được chạy.' : 'Lượt chạy chưa đến bước đánh giá.'), runIssues });
  }

  onEnd(): void {
    if (!this.results.size && !this.setupIssues.length) return; // --list discovers tests without running them.
    const cases: Row[] = this.planned.map(test => this.results.get(test.id) ?? {
      id: caseId(test.title)!, outcome: 'not-run', runnerStatus: 'skipped',
      detail: 'Không có kết quả từ Playwright.', runIssues: [],
    });
    const counts = cases.reduce<Partial<Record<Outcome, number>>>((total, row) => {
      total[row.outcome] = (total[row.outcome] || 0) + 1;
      return total;
    }, {});
    fs.mkdirSync(path.dirname(this.options.outputFile), { recursive: true });
    fs.writeFileSync(this.options.outputFile, JSON.stringify({ counts, setupIssues: this.setupIssues, cases }, null, 2));
    console.log('Phân loại defect: ' + JSON.stringify(counts));
  }
}
