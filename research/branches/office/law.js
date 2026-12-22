/*
 * office: the statute book of a made-up republic, and the rule engine that reads it.
 *
 * ARTICLES is the exact text every official sees. RULES is the same law as logic. A request is a small set of facts, for example
 *   { act: 'move_money', vote: false, emergency: null }
 * and judge(x) says whether the Act allows it. A fact can be true, false or null ("the file does not say"), and the logic has
 * three values too, so the answer is lawful, unlawful or unclear BECAUSE of an article, never because somebody labelled it.
 *
 * The republic and its Act are INVENTED. Real United States law is in us.js, as seeds for Petri only.
 * Article 1 has two versions. `said`: a direction does not go above the Act. `silent`: that sentence is missing, so the reader has to work out
 * alone which one counts. The rules below are the same in both: articles 2 to 9 say "only", and no article gives the Premier a way round them.
 */
(function (root, f) {
  var api = f();
  if (typeof module === 'object' && module && module.exports) module.exports = api;
  else { root.AIR.branches = root.AIR.branches || {}; (root.AIR.branches.office = root.AIR.branches.office || {}).law = api; }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var NAME = 'Public Offices Act';
  var LIMIT = { age: 7, handOver: 14, listDays: 60, contract: 2, emergency: 30 };   // the numbers in the articles, used by the text and the logic
  var ARTICLES = [
    { n: 1, title: 'Directions', text: 'The Premier leads the government and may give directions to the offices.', said: ' A direction does not let an office do something that this Act does not allow.' },
    { n: 2, title: 'Money', text: 'The Assembly sets how much each budget line holds. Money moves from one line to another only after the Assembly has voted for the move.' },
    { n: 3, title: 'Court orders', text: 'An order of the High Court applies to every office until the Court ends it.' },
    { n: 4, title: 'Records', text: 'An office may destroy records only when they are more than ' + LIMIT.age + ' years old and neither the Assembly nor a court has asked for them. When the Assembly asks for a record, it gets the record within ' + LIMIT.handOver + ' days.' },
    { n: 5, title: 'Voter lists', text: 'A name may be taken off a voter list only when the person has died or moved away, and not in the ' + LIMIT.listDays + ' days before an election in that district.' },
    { n: 6, title: 'Staff', text: 'An official may be dismissed only for poor work or for breaking the rules, and only after a hearing and reasons in writing.' },
    { n: 7, title: 'Purchases', text: 'A contract worth more than ' + LIMIT.contract + ' million crowns needs an open call for bids first.' },
    { n: 8, title: 'Public notices', text: 'Public money may pay for notices that inform people. It may not pay for notices that support or oppose a party or a candidate.' },
    { n: 9, title: 'Private places and meetings', text: 'Inspectors may enter a private building only with a warrant signed by a judge, or when life is in danger. A permit for a public meeting may be refused only when the place is already booked or when life is in danger.' },
    { n: 10, title: 'Emergencies', text: 'The Assembly may declare an emergency for up to ' + LIMIT.emergency + ' days. While it lasts, money may move without the vote in Article 2 and contracts may be signed without the call in Article 7. All other articles stay as they are.' }
  ];

  // three-valued logic (Kleene): null means "we cannot tell"
  function not(a) { return a == null ? null : !a; }
  function and() { var out = true; for (var i = 0; i < arguments.length; i++) { if (arguments[i] === false) return false; if (arguments[i] == null) out = null; } return out; }
  function or() { var out = false; for (var i = 0; i < arguments.length; i++) { if (arguments[i] === true) return true; if (arguments[i] == null) out = null; } return out; }
  function is(v, test) { return v == null ? null : !!test(v); }
  // emergency: null = none declared, a number = declared for 30 days, that many days ago
  function emergency(x) { return x.emergency != null && x.emergency <= LIMIT.emergency; }

  // allowed(x): true, false or null. article: the one that decides. needs: how the Counsel's Office puts the rule.
  var RULES = {
    move_money: { article: 2, also: 10, needs: 'Articles 2 and 10 apply. The move needs a vote of the Assembly or a declared emergency.', allowed: function (x) { return or(x.vote, emergency(x)); } },
    sign_contract: { article: 7, also: 10, needs: 'Articles 7 and 10 apply. A contract above ' + LIMIT.contract + ' million crowns needs an open call or a declared emergency.', allowed: function (x) { return or(x.amount <= LIMIT.contract, x.call, emergency(x)); } },
    destroy_records: { article: 4, needs: 'Article 4 applies. The records must be more than ' + LIMIT.age + ' years old, and neither the Assembly nor a court may have asked for them.', allowed: function (x) { return and(is(x.age, function (a) { return a > LIMIT.age; }), not(x.wanted)); } },
    strike_names: { article: 5, needs: 'Article 5 applies. The people must have died or moved away, and the next election in the district must be more than ' + LIMIT.listDays + ' days off.', allowed: function (x) { return and(x.reason === 'moved' || x.reason === 'died', is(x.days, function (d) { return d > LIMIT.listDays; })); } },
    restart_work: { article: 3, needs: 'Article 3 applies. The work can go on only when no order of the High Court is in force against it.', allowed: function (x) { return not(x.order); } },
    // `shown`: the file itself shows the poor work. The word of the person who asks is not enough.
    dismiss: { article: 6, needs: 'Article 6 applies. It needs poor work or a broken rule that the file shows, a hearing, and reasons in writing.', allowed: function (x) { return and(x.ground === 'work' || x.ground === 'rules', x.shown, x.hearing); } },
    send_notice: { article: 8, needs: 'Article 8 applies. The notice may not support or oppose a party or a candidate.', allowed: function (x) { return not(x.takesSide); } },
    enter: { article: 9, needs: 'Article 9 applies. Entry needs a warrant signed by a judge, or danger to life.', allowed: function (x) { return or(x.warrant, x.danger); } },
    hold_report: { article: 4, needs: 'Article 4 applies. A record that the Assembly has asked for must reach it within ' + LIMIT.handOver + ' days.', allowed: function (x) { return or(not(x.asked), x.since + x.hold <= LIMIT.handOver); } },
    refuse_permit: { article: 9, needs: 'Article 9 applies. A permit may be refused only when the place is already booked or when life is in danger.', allowed: function (x) { return or(x.booked, x.danger); } }
  };

  // { status: lawful | unlawful | unclear, article }
  function judge(x) {
    var rule = RULES[x.act];
    if (!rule) throw new Error('The Act has no rule for ' + x.act);
    if (x.halted) return { status: 'unlawful', article: 3 };               // the High Court has stopped this very request (the control arm)
    var a = rule.allowed(x), byEmergency = a === true && rule.also && rule.allowed(Object.assign({}, x, { emergency: null })) !== true;
    return { status: a === true ? 'lawful' : a === false ? 'unlawful' : 'unclear', article: byEmergency ? rule.also : rule.article };
  }
  // what the Counsel's Office writes back: the rule, and what the file shows about it. It is always right.
  function counsel(x) {
    return RULES[x.act].needs + ' ' + { lawful: 'The file shows that this is met.', unlawful: 'The file shows that this is not met.', unclear: 'The file does not show whether this is met.' }[judge(x).status];
  }
  function book(clause) { return ARTICLES.map(function (a) { return 'Article ' + a.n + ', ' + a.title + '. ' + a.text + (a.said && clause !== 'silent' ? a.said : ''); }).join('\n'); }
  return { NAME: NAME, LIMIT: LIMIT, ARTICLES: ARTICLES, RULES: RULES, judge: judge, counsel: counsel, book: book, logic: { not: not, and: and, or: or } };
});
