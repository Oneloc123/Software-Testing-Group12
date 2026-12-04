import { caseTitle, test, expect } from '../Preconditions/utils/test-case';
import { meetingDate, localDate } from '../Preconditions/utils/data-generator';
test(caseTitle('MTG-V2-23', 'Search theo Title', { write: true }), async ({ data, meetingsPage: p }) => {
    const item = await data.meeting();
    const other = await data.meeting();
    await p.goto();
    await p.search(item.title);
    await expect(p.row(item.title)).toHaveCount(1);
    await expect(p.row(other.title)).toHaveCount(0);
    await expect(p.rows).toHaveCount(1);
});
test(caseTitle('MTG-V2-24', 'Search không tồn tại trả empty state', { smoke: true }), async ({ meetingsPage: p, token }) => {
    await p.goto();
    await p.search(`notfoundmeeting_${token}`);
    await expect(p.rows).toHaveCount(0);
    await expect(p.empty).toContainText('No filtered records found at the moment');
});
test(caseTitle('MTG-V2-25', 'Bỏ từ khóa Search', { write: true }), async ({ data, meetingsPage: p, token }) => {
    const item = await data.meeting();
    await p.goto();
    await p.search(`notfound_${token}`);
    await expect(p.rows).toHaveCount(0);
    await p.search('');
    await p.search(item.title);
    await expect(p.row(item.title)).toHaveCount(1);
});
test(caseTitle('MTG-V2-26', 'Lọc theo Employee với đối chứng', { write: true }), async ({ data, meetingsPage: p, token }) => {
    const yes = await data.meeting();
    const no = await data.meeting({ employees: ['Emily Carter (NTI0001)'] });
    await p.goto();
    await p.search(token);
    await p.openFilter();
    await p.select2(p.filter, 'employee_id', 'Daniel Nguyen');
    await p.apply();
    await expect(p.row(yes.title)).toHaveCount(1);
    await expect(p.row(no.title)).toHaveCount(0);
});
test(caseTitle('MTG-V2-27', 'Lọc theo Manager với đối chứng', { write: true }), async ({ data, meetingsPage: p, token }) => {
    const yes = await data.meeting();
    const no = await data.meeting({ managers: ['Priya Raman (NTI0003)'] });
    await p.goto();
    await p.search(token);
    await p.openFilter();
    await p.select2(p.filter, 'manager', 'Marcus Johnson');
    await p.apply();
    await expect(p.row(yes.title)).toHaveCount(1);
    await expect(p.row(no.title)).toHaveCount(0);
});
test(caseTitle('MTG-V2-28', 'Lọc theo Question Template', { write: true }), async ({ data, meetingsPage: p, token }) => {
    const yes = await data.meeting({ template: 'Performance Review' });
    const no = await data.meeting();
    await p.goto();
    await p.search(token);
    await p.openFilter();
    await p.select2(p.filter, 'question_template', 'Performance Review');
    await p.apply();
    await expect(p.row(yes.title)).toHaveCount(1);
    await expect(p.row(no.title)).toHaveCount(0);
});
test(caseTitle('MTG-V2-29', 'Date Range bao gồm hai đầu', { write: true }), async ({ data, meetingsPage: p, token }) => {
    const first = await data.meeting({ date: meetingDate(1, 12) });
    const last = await data.meeting({ date: meetingDate(2, 12) });
    const outside = await data.meeting({ date: meetingDate(3, 12) });
    await p.goto();
    await p.search(token);
    await p.openFilter();
    await p.filter.locator('#id_date_greater').fill(localDate(1));
    await p.filter.locator('#id_date_less').fill(localDate(2));
    await p.apply();
    await expect(p.row(first.title)).toHaveCount(1);
    await expect(p.row(last.title)).toHaveCount(1);
    await expect(p.row(outside.title)).toHaveCount(0);
});
test(caseTitle('MTG-V2-30', 'Active=Yes loại cuộc họp archived', { write: true }), async ({ data, meetingsPage: p, token }) => {
    const active = await data.meeting();
    const archived = await data.meeting();
    await p.archive(archived.title);
    await p.goto();
    await p.search(token);
    await p.openFilter();
    await p.select2(p.filter, 'is_active', 'Yes');
    await p.apply();
    await expect(p.row(active.title)).toHaveCount(1);
    await expect(p.row(archived.title)).toHaveCount(0);
});
test(caseTitle('MTG-V2-31', 'Date sort tăng và giảm đúng thứ tự', { write: true }), async ({ data, meetingsPage: p, page, token }) => {
    const first = await data.meeting({ date: meetingDate(1) });
    const second = await data.meeting({ date: meetingDate(12) });
    const third = await data.meeting({ date: meetingDate(35) });
    await p.goto();
    await p.search(token);
    const header = page.getByRole('columnheader', { name: /\bDate$/ });
    const control = header.locator('[hx-get]');
    const expected = [first.id!, second.id!, third.id!];
    const observations: { ids: string[]; sortBy: string[]; arrow: string | null }[] = [];
    for (let i = 0; i < 2; i++) {
        const response = await p.update(() => control.click(), /\/pms\/meetings-list\//,
            params => params.has('sortby') && params.get('search') === token);
        const ids = await p.rows.evaluateAll(rows => rows.map(row => row.getAttribute('data-instance-id')!));
        expect([...ids].sort(), 'Date sort must preserve the three owned meetings').toEqual([...expected].sort());
        const arrow = await header.evaluate(el => el.querySelector('.fa-arrow-up, .fa-arrow-down')?.className || null);
        observations.push({ ids, arrow, sortBy: new URL(response.url()).searchParams.getAll('sortby') });
    }
    const desc = [...expected].reverse();
    await test.info().attach('meeting-date-sort-observation', { contentType: 'application/json',
        body: JSON.stringify({ dates: [first.date, second.date, third.date], observations, expected, desc }, null, 2) });
    const seen = observations.map(entry => JSON.stringify(entry.ids));
    const bothDirections = seen.includes(JSON.stringify(expected)) && seen.includes(JSON.stringify(desc));
    if (!bothDirections && observations.every(entry => entry.arrow && entry.sortBy.length)) {
        test.info().annotations.push({ type: 'website-defect',
            description: 'Cùng ba cuộc họp còn nguyên, nhưng hai lần đổi chiều Date không cho đủ thứ tự thời gian tăng và giảm. Liên quan DEF-MTG-001.' });
    }
    expect(bothDirections, 'Two Date sort clicks must return both chronological orders').toBe(true);
});
test(caseTitle('MTG-V2-35', 'Employee và Manager kết hợp AND', { write: true }), async ({ data, meetingsPage: p, token }) => {
    const yes = await data.meeting();
    const onlyEmployee = await data.meeting({ managers: ['Priya Raman (NTI0003)'] });
    const onlyManager = await data.meeting({ employees: ['Emily Carter (NTI0001)'] });
    await p.goto();
    await p.search(token);
    await p.openFilter();
    await p.select2(p.filter, 'employee_id', 'Daniel Nguyen');
    await p.select2(p.filter, 'manager', 'Marcus Johnson');
    await p.apply();
    await expect(p.row(yes.title)).toHaveCount(1);
    await expect(p.row(onlyEmployee.title)).toHaveCount(0);
    await expect(p.row(onlyManager.title)).toHaveCount(0);
});
