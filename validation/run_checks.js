#!/usr/bin/env node
/* ============================================================
   run_checks.js — head-less execution of every validation case.

   Usage:  node validation/run_checks.js
   Exit code 0 if all checks pass, 1 otherwise.
   ============================================================ */
'use strict';

var Validate = require('../js/validate.js');

var results = Validate.run();
var circle  = Validate.checkOnCircle();

var allPass = true;

console.log('\n=== EMT 5203 — validation of the 2D stress / rosette analyser ===\n');

results.forEach(function (r) {
  var status = r.pass ? 'PASS' : 'FAIL';
  if (!r.pass) allPass = false;

  console.log(r.id + '  ' + r.title);
  console.log('    ' + status);

  r.checks.forEach(function (c) {
    console.log(
      '      ' + c.key.padEnd(12) +
      ' expected=' + c.expected.toFixed(4).padStart(12) +
      '  computed=' + c.computed.toFixed(4).padStart(12) +
      '  |err|=' + c.error.toExponential(2).padStart(10) +
      '  ' + (c.pass ? 'ok' : 'MISMATCH')
    );
  });
  console.log('');
});

console.log('Mohr-circle consistency (point P on the circle):');
circle.forEach(function (c) {
  if (!c.pass) allPass = false;
  console.log('  ' + c.id + '  residual=' + c.residual.toExponential(2) +
              '  ' + (c.pass ? 'ok' : 'MISMATCH'));
});

console.log('\n' + (allPass
  ? 'ALL CHECKS PASSED'
  : 'SOME CHECKS FAILED') + '\n');

process.exit(allPass ? 0 : 1);
