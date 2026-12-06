import test from 'node:test';
import assert from 'node:assert/strict';
import {olaExercises, olaYears, normalizeOlaYears} from '../dist/ola-exercises.js';
import {exercises as coreExercises} from '../dist/course.js';
import {emptyProgress, validateProgress, gradeText, summary} from '../dist/progress.js';

test('each supplied OLA has at least 20 distinct, sourced exercises', () => {
 const ids = [...coreExercises, ...olaExercises].map(e => e.id);
 assert.equal(new Set(ids).size, ids.length);
 for (const year of ['1', '2', '3', '4', '5']) {
  assert.equal(olaYears.find(y => y.id === year).available, true);
  const pool = olaExercises.filter(e => e.olaYear === year);
  assert.ok(pool.length >= 20, `OLA ${year}: ${pool.length}`);
  assert.equal(new Set(pool.map(e => e.title)).size, pool.length);
  for (const e of pool) {
   assert.ok(e.source && e.sourceFile && e.olaSubtask && e.explanation && e.hint, e.id);
   assert.equal(e.olaTask, e.olaSubtask.split('.')[0]);
  }
 }
 assert.deepEqual(normalizeOlaYears(['3','1','1','2','4','5','bad']), ['1','2','3','4','5']);
 assert.deepEqual(normalizeOlaYears(null), []);
});

test('reading exercises accept their answer and reject every distractor', () => {
 const pool = olaExercises.filter(e => e.kind === 'choice');
 assert.equal(pool.length, 20);
 for (const e of pool) {
  assert.ok(e.setup.length > 10, e.id);
  assert.equal(new Set(e.options).size, e.options.length, e.id);
  assert.ok(Number.isInteger(e.answer) && e.answer >= 0 && e.answer < e.options.length, e.id);
  assert.equal(e.solution, e.options[e.answer], e.id);
  for (let i = 0; i < e.options.length; i++) assert.equal(gradeText(e, String(i)), i === e.answer, e.id);
 }
});

test('OLA selections and progress survive backup validation', () => {
 const progress = emptyProgress();
 progress.enabledOlaYears = ['1','2','3','4','5'];
 const ex = olaExercises.find(e => e.olaYear === '1');
 progress.attempts.push({exerciseId: ex.id, topic: ex.topic, correct: true, seconds: 12, at: '2026-11-13T09:00:00Z'});
 const restored = validateProgress(JSON.parse(JSON.stringify(progress)));
 assert.deepEqual(normalizeOlaYears(restored.enabledOlaYears), ['1','2','3','4','5']);
 assert.ok(summary(restored, olaExercises).solved.has(ex.id));
});


test('every OLA prioritizes writing R code over multiple choice', () => {
 for (const year of ['1', '2', '3', '4', '5']) {
  const pool = olaExercises.filter(e => e.olaYear === year);
  assert.equal(pool.filter(e => e.kind === 'code').length, 16, `OLA ${year}`);
  assert.equal(pool.filter(e => e.kind === 'choice').length, 4, `OLA ${year}`);
  for (const e of pool.filter(e => e.id.includes('-code-'))) {
   assert.ok(e.starter.includes('#') && !e.starter.includes(e.solution), e.id);
   assert.ok(!e.options && e.answer === undefined, e.id);
  }
 }
});
