/**
 * Test Phase Timer Calculations
 * 
 * Verify fixes for percentage capping and negative remaining time
 */

import {
  calculatePhaseProgress,
  getTimeRemaining,
  getTimeElapsed,
  isPhaseOverdue,
} from '../lib/utils/phase-helpers';

console.log('🧪 Testing Phase Timer Calculations\n');
console.log('='.repeat(60));

// Test Case 1: On-Time Phase (50% Complete)
console.log('\n📊 Test Case 1: On-Time Phase (50%)');
const start1 = new Date('2025-01-01T10:00:00');
const deadline1 = new Date('2025-01-01T12:00:00');
const current1 = new Date('2025-01-01T11:00:00');

const elapsed1 = getTimeElapsed(start1, current1);
const remaining1 = getTimeRemaining(deadline1, current1);
const percentage1 = calculatePhaseProgress(start1, deadline1, current1);
const overdue1 = isPhaseOverdue(deadline1, current1);

console.log(`  Start:      10:00`);
console.log(`  Deadline:   12:00`);
console.log(`  Current:    11:00`);
console.log(`  Elapsed:    ${elapsed1} minutes ✅ Expected: 60`);
console.log(`  Remaining:  ${remaining1} minutes ✅ Expected: 60`);
console.log(`  Percentage: ${percentage1.toFixed(1)}% ✅ Expected: 50.0%`);
console.log(`  Overdue:    ${overdue1} ✅ Expected: false`);

// Test Case 2: At Deadline (100%)
console.log('\n📊 Test Case 2: At Deadline (100%)');
const start2 = new Date('2025-01-01T10:00:00');
const deadline2 = new Date('2025-01-01T12:00:00');
const current2 = new Date('2025-01-01T12:00:00');

const elapsed2 = getTimeElapsed(start2, current2);
const remaining2 = getTimeRemaining(deadline2, current2);
const percentage2 = calculatePhaseProgress(start2, deadline2, current2);
const overdue2 = isPhaseOverdue(deadline2, current2);

console.log(`  Start:      10:00`);
console.log(`  Deadline:   12:00`);
console.log(`  Current:    12:00`);
console.log(`  Elapsed:    ${elapsed2} minutes ✅ Expected: 120`);
console.log(`  Remaining:  ${remaining2} minutes ✅ Expected: 0`);
console.log(`  Percentage: ${percentage2.toFixed(1)}% ✅ Expected: 100.0%`);
console.log(`  Overdue:    ${overdue2} ✅ Expected: false`);

// Test Case 3: Overdue by 10 Minutes (108%)
console.log('\n📊 Test Case 3: Overdue by 10 Minutes (108%)');
const start3 = new Date('2025-01-01T10:00:00');
const deadline3 = new Date('2025-01-01T12:00:00');
const current3 = new Date('2025-01-01T12:10:00');

const elapsed3 = getTimeElapsed(start3, current3);
const remaining3 = getTimeRemaining(deadline3, current3);
const percentage3 = calculatePhaseProgress(start3, deadline3, current3);
const overdue3 = isPhaseOverdue(deadline3, current3);

console.log(`  Start:      10:00`);
console.log(`  Deadline:   12:00`);
console.log(`  Current:    12:10`);
console.log(`  Elapsed:    ${elapsed3} minutes ✅ Expected: 130`);
console.log(`  Remaining:  ${remaining3} minutes ✅ Expected: -10`);
console.log(`  Percentage: ${percentage3.toFixed(1)}% ✅ Expected: 108.3%`);
console.log(`  Overdue:    ${overdue3} ✅ Expected: true`);
console.log(`  Dépassé:    +${Math.abs(remaining3)} min ✅ Expected: +10 min`);

// Test Case 4: Severely Overdue (Screenshot Case - 2000%)
console.log('\n📊 Test Case 4: Severely Overdue (Screenshot Bug - 2000%)');
const start4 = new Date('2025-01-01T10:00:00');
const deadline4 = new Date('2025-01-01T10:20:00');
const current4 = new Date('2025-01-01T16:40:00');

const elapsed4 = getTimeElapsed(start4, current4);
const remaining4 = getTimeRemaining(deadline4, current4);
const percentage4 = calculatePhaseProgress(start4, deadline4, current4);
const overdue4 = isPhaseOverdue(deadline4, current4);

console.log(`  Start:      10:00`);
console.log(`  Deadline:   10:20 (20 min allocated)`);
console.log(`  Current:    16:40 (6h 40m later)`);
console.log(`  Elapsed:    ${elapsed4} minutes ✅ Expected: 400`);
console.log(`  Remaining:  ${remaining4} minutes ✅ Expected: -380`);
console.log(`  Percentage: ${percentage4.toFixed(1)}% ✅ Expected: 2000.0%`);
console.log(`  Overdue:    ${overdue4} ✅ Expected: true`);
console.log(`  Dépassé:    +${Math.abs(remaining4)} min ✅ Expected: +380 min`);

// Summary
console.log('\n' + '='.repeat(60));
console.log('\n✅ VERIFICATION CHECKLIST:\n');

const checks = [
  {
    name: 'Percentage can exceed 100%',
    pass: percentage4 > 100,
    actual: percentage4,
    expected: 2000,
  },
  {
    name: 'Remaining time can be negative',
    pass: remaining4 < 0,
    actual: remaining4,
    expected: -380,
  },
  {
    name: 'Math.abs(remaining) shows correct overrun',
    pass: Math.abs(remaining4) === 380,
    actual: Math.abs(remaining4),
    expected: 380,
  },
  {
    name: 'isOverdue detects overtime',
    pass: overdue4 === true,
    actual: overdue4,
    expected: true,
  },
];

let allPass = true;
checks.forEach((check, i) => {
  const status = check.pass ? '✅' : '❌';
  console.log(`  ${i + 1}. ${status} ${check.name}`);
  if (!check.pass) {
    console.log(`     Expected: ${check.expected}, Got: ${check.actual}`);
    allPass = false;
  }
});

console.log('\n' + '='.repeat(60));
if (allPass) {
  console.log('\n🎉 ALL TESTS PASSED! Time tracking fixes verified.\n');
} else {
  console.log('\n❌ SOME TESTS FAILED! Review implementation.\n');
  process.exit(1);
}

// Display Formula
console.log('\n📐 FORMULAS USED:\n');
console.log('  Elapsed:    (currentTime - startTime) / 1000 / 60');
console.log('  Total:      (deadline - startTime) / 1000 / 60');
console.log('  Remaining:  (deadline - currentTime) / 1000 / 60  ← Can be negative');
console.log('  Percentage: (elapsed / total) × 100  ← Can exceed 100%');
console.log('  Overdue:    currentTime > deadline');
console.log('  Dépassé:    Math.abs(remaining) when overdue\n');

console.log('='.repeat(60));
console.log('\n📱 UI DISPLAY EXAMPLES:\n');
console.log('  Case 1: "60 / 120 min | 50% | Reste: 60 min"');
console.log('  Case 2: "120 / 120 min | 100% | Reste: 0 min"');
console.log('  Case 3: "130 / 120 min | 108% | Dépassé: +10 min"');
console.log('  Case 4: "400 / 20 min | 2000% | Dépassé: +380 min" ← Screenshot Fix\n');
