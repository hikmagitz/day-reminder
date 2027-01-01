import test from 'node:test';
import assert from 'node:assert/strict';
import { activeMessages, addDays, gradeCard, localNow, nextBirthday, occurs, period, report, score, shiftPeriod } from '../js/logic.js';
import { dueReminders } from '../js/reminders.js';

const run = (from, n, points = 1) => Array.from({ length: n }, (_, i) => ({ task_id: 't', day: addDays(from, i), points }));
const task = (o) => ({ id: 't', title: 'Lire', start_day: '2027-01-01', repeat: 'none', weekdays: [], at_time: null, remind_min: null, ...o });

test('bonus de 5 points tous les 10 jours d’affilée', () => {
  assert.equal(score(run('2027-01-01', 9), '2027-01-09').bonus, 0);
  assert.equal(score(run('2027-01-01', 10), '2027-01-10').total, 15);
  assert.equal(score(run('2027-01-01', 20), '2027-01-20').bonus, 10);
  // Un trou remet le compteur à zéro.
  const gap = [...run('2027-01-01', 9), ...run('2027-01-11', 9)];
  assert.equal(score(gap, '2027-01-19').bonus, 0);
  // Plusieurs tâches le même jour ne comptent que pour un jour.
  const many = Array.from({ length: 10 }, () => ({ task_id: 'x', day: '2027-01-01', points: 2 }));
  assert.deepEqual([score(many, '2027-01-01').bonus, score(many, '2027-01-01').base], [0, 20]);
});

test('la série reste vivante jusqu’à la fin du lendemain', () => {
  assert.equal(score(run('2027-01-01', 3), '2027-01-04').streak, 3);
  assert.equal(score(run('2027-01-01', 3), '2027-01-05').streak, 0);
  assert.equal(score([], '2027-01-05').streak, 0);
});

test('répétitions', () => {
  assert.ok(occurs(task({ repeat: 'weekly', weekdays: [1] }), '2027-01-04'));
  assert.ok(!occurs(task({ repeat: 'weekly', weekdays: [1] }), '2027-01-05'));
  assert.ok(occurs(task({ repeat: 'monthly', start_day: '2027-01-31' }), '2027-02-28'));
  assert.ok(!occurs(task({ repeat: 'daily', archived_on: '2027-01-03' }), '2027-01-03'));
  assert.ok(occurs(task({ repeat: 'daily', archived_on: '2027-01-03' }), '2027-01-02'));
  assert.ok(!occurs(task({ repeat: 'daily', end_day: '2027-01-02' }), '2027-01-03'));
});

test('périodes', () => {
  assert.deepEqual(period('week', '2027-01-03'), { kind: 'week', start: '2026-12-28', end: '2027-01-03' });
  assert.equal(shiftPeriod(period('month', '2027-01-15'), -1).start, '2026-12-01');
  assert.equal(shiftPeriod(period('year', '2027-01-15'), 1).end, '2028-12-31');
});

test('bilan : prévu, fait, argent', () => {
  const data = {
    tasks: [task({ repeat: 'daily', project_id: 'p' })],
    completions: run('2027-01-01', 3, 2),
    transactions: [{ kind: 'expense', amount: '12.50', category: 'food', day: '2027-01-02' }, { kind: 'income', amount: 100, category: 'other', day: '2027-02-02' }],
  };
  const r = report(data, period('month', '2027-01-04'), '2027-01-04');
  assert.deepEqual([r.done, r.planned, r.rate, r.points, r.spent, r.earned], [3, 4, 0.75, 6, 12.5, 0]);
  assert.deepEqual(r.byProject, [{ id: 'p', value: 3 }]);
  assert.equal(report(data, period('year', '2027-01-04'), '2027-01-04').series[0].value, 3);
});

test('anniversaires, 29 février compris', () => {
  assert.deepEqual(nextBirthday({ month: 2, day: 29, year: 2000 }, '2027-02-20'), { date: '2027-02-28', inDays: 8, age: 27 });
  assert.equal(nextBirthday({ month: 1, day: 1 }, '2027-01-02').date, '2028-01-01');
});

test('rappels : bon fuseau, bonne minute, pas si la tâche est faite', () => {
  const profile = { lang: 'fr', timezone: 'Europe/Paris', morning_time: '08:00' };
  const data = { profile, tasks: [task({ at_time: '09:00:00', remind_min: 15 })], completions: [], birthdays: [], words: [] };
  const at = (iso) => dueReminders(data, new Date(iso)).filter((r) => r.key.startsWith('task'));
  assert.equal(at('2027-01-01T07:44:00Z').length, 0);
  assert.equal(at('2027-01-01T07:45:00Z').length, 1);
  assert.equal(at('2027-01-01T07:56:00Z').length, 0);
  data.completions = [{ task_id: 't', day: '2027-01-01' }];
  assert.equal(at('2027-01-01T07:45:00Z').length, 0);
  // Rappel la veille pour une tâche juste après minuit.
  const night = { ...data, tasks: [task({ start_day: '2027-01-02', at_time: '00:10', remind_min: 30 })], completions: [] };
  assert.equal(dueReminders(night, new Date('2027-01-01T22:40:00Z')).length, 1);
});

test('résumé du matin, anniversaire et bilan mensuel', () => {
  const data = {
    profile: { lang: 'ar', timezone: 'UTC', morning_time: '08:00' }, tasks: [task({ start_day: '2027-02-01' })], completions: [],
    birthdays: [{ id: 'b', name: 'Lina', month: 2, day: 8, remind_days: 7 }], words: [{ body: 'Bravo', author: 'Lina' }],
  };
  const keys = dueReminders(data, new Date('2027-02-01T08:03:00Z')).map((r) => r.key.split(':')[0]);
  assert.deepEqual(keys, ['morning', 'birthday', 'recap']);
  data.profile.morning_time = null;
  assert.ok(!dueReminders(data, new Date('2027-02-01T08:03:00Z')).some((r) => r.key.startsWith('morning')));
});

test('heure locale', () => assert.deepEqual(localNow(new Date('2027-01-01T23:30:00Z'), 'Europe/Paris'), { day: '2027-01-02', min: 30 }));

test('messages : récurrence, moment, et plage qui passe minuit', () => {
  const m = (o) => ({ body: 'x', repeat: 'daily', weekdays: [], start_day: '2027-01-01', end_day: null, from_time: null, to_time: null, ...o });
  const on = (o, day, min) => activeMessages([m(o)], day, min).length === 1;
  assert.ok(on({}, '2027-01-01', 0) && on({}, '2027-01-05', 1439) && !on({}, '2026-12-31', 600));
  const evening = { from_time: '18:00:00' };
  assert.ok(!on(evening, '2027-01-01', 1079) && on(evening, '2027-01-01', 1080));
  const morning = { from_time: '06:00', to_time: '12:00' };
  assert.ok(on(morning, '2027-01-01', 360) && !on(morning, '2027-01-01', 720));
  const night = { repeat: 'weekly', weekdays: [1], from_time: '22:00', to_time: '06:00' }; // lundi 4 janvier
  assert.ok(on(night, '2027-01-04', 1380) && on(night, '2027-01-05', 120) && !on(night, '2027-01-04', 120) && !on(night, '2027-01-05', 1380));
  assert.ok(on({ repeat: 'none', start_day: '2027-01-03' }, '2027-01-03', 5) && !on({ repeat: 'none', start_day: '2027-01-03' }, '2027-01-04', 5));
  assert.equal(activeMessages([{ body: 'ancien', author: 'L' }], '2027-01-01', 0).length, 1); // avant la mise à jour de la base
});

test('flashcards : une carte sue revient de plus en plus tard', () => {
  assert.deepEqual(gradeCard({ level: 0 }, true, '2027-01-01'), { level: 1, due_day: '2027-01-02' });
  assert.deepEqual(gradeCard({ level: 6 }, true, '2027-01-01'), { level: 6, due_day: '2027-03-02' });
  assert.deepEqual(gradeCard({ level: 4 }, false, '2027-01-01'), { level: 0, due_day: '2027-01-01' });
});
