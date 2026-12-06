export type LegalReviewState = 'unchecked' | 'reviewing' | 'accepted';
export type LegalReviewAction =
  | { type: 'toggle' }
  | { type: 'dismiss' }
  | { type: 'accept'; documentReady: boolean };

export function legalReviewReducer(state: LegalReviewState, action: LegalReviewAction): LegalReviewState {
  if (action.type === 'toggle') return state === 'accepted' ? 'unchecked' : 'reviewing';
  if (action.type === 'dismiss') return state === 'reviewing' ? 'unchecked' : state;
  return state === 'reviewing' && action.documentReady ? 'accepted' : state;
}