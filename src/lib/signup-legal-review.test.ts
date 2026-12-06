import { test } from 'node:test';
import assert from 'node:assert/strict';
import { legalReviewReducer } from './signup-legal-review';

test('clicking an unchecked box opens review without accepting', () => {
  assert.equal(legalReviewReducer('unchecked', { type: 'toggle' }), 'reviewing');
});
test('closing or cancelling review leaves the box unchecked', () => {
  assert.equal(legalReviewReducer('reviewing', { type: 'dismiss' }), 'unchecked');
});
test('only explicit acceptance of a loaded document ticks the box', () => {
  assert.equal(legalReviewReducer('reviewing', { type: 'accept', documentReady: true }), 'accepted');
  assert.equal(legalReviewReducer('reviewing', { type: 'accept', documentReady: false }), 'reviewing');
  assert.equal(legalReviewReducer('unchecked', { type: 'accept', documentReady: true }), 'unchecked');
});
test('clicking an accepted box unticks without reopening review', () => {
  assert.equal(legalReviewReducer('accepted', { type: 'toggle' }), 'unchecked');
});