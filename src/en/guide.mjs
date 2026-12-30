// Text for the interactive guide. The page is src/guide/page.html and the Spanish text, src/es/guide.mjs: same steps and replies.
// The format is explained at the top of the Spanish file.
const cp02 = (s) => (s.aviso ? 'An expired coupon warns and keeps the total' : 'An expired coupon keeps the total');

export default {
  title: 'Interactive guide · Agentic Testing',
  description: 'Practice how to use the agentic testing flow: five example conversations where you reply.',
  noscript: 'This guide needs JavaScript. The same information is in USAGE-GUIDE.md and on the site.',
  home: '{{SITE}}en/',
  other: ['Español', '{{SITE}}guia-interactiva.html', 'es'],
  h1: 'Practice how to use it',
  lede: [
    'You ask for something in one sentence, the agent works and shows you what it did, and it does not continue until you approve. Pick a situation and reply as you would in your project: it is a simulation, nothing is run.',
  ],
  ui: {
    nav: 'Site', menu: 'What do you want to do?', chat: 'Example conversation', agent: 'Agent', you: 'You', send: 'Send',
    tip: 'Keep in mind:', reply: 'Choose your reply', kept: 'What stays in your repo', real: 'To do it in your project, type',
    next: 'Continue', again: 'Repeat this one', copy: 'Copy', copied: 'Copied', cant: 'Select it',
    step: (a, b) => `Step ${a} of ${b}`,
  },
  shot: { app: 'Checkout', pay: 'Pay' },

  lessons: [
    {
      id: 'setup', name: 'Set up the project', when: 'Only once, at the start',
      steps: [
        {
          tab: 'Detect', title: 'Start with this sentence', say: 'Set up the project for agentic testing.',
          where: 'With the plugin already [installed]({{SITE}}en/guide/install), open Claude Code or Cursor in your tests repo and type:',
          text: 'I looked at your repo. I have not written anything yet. This is what I found:',
          rows: (s) => [
            ['Tests', 'Playwright, in `tests/e2e`'],
            ['Tickets', s.azure ? 'Azure DevOps, with the PROJ prefix' : 'Jira, with the PROJ prefix', '', '', s.azure],
            ['Browser', 'Playwright MCP, connected'],
          ],
          ask: 'Is this right, or do you want to correct something?',
          tip: 'correct what is wrong now. Everything else starts from this.',
          options: [
            { say: "It's right, let's continue.", next: true },
            { say: 'The tickets are in Azure DevOps, not in Jira.', set: 'azure', answer: 'Corrected. The rest stays the same:' },
          ],
        },
        {
          tab: 'Decide',
          text: 'I will ask you topic by topic, one per message. There are eight; this one is about how you write tests. I saw that your selectors use `data-testid`.',
          ask: 'Do I keep it as a rule for new tests?',
          tip: "if you don't know yet, “later” is a valid answer. It stays pending, and you get asked when it is needed.",
          options: [
            { say: 'Yes, and make it mandatory.', next: true, lead: 'Noted, with your name as the owner of the decision.' },
            { say: 'Later.', next: true, lead: 'It stays pending.' },
          ],
        },
        {
          tab: 'Connect',
          text: 'I can test on the real app, like a person, whatever is not worth automating. For that I need to drive a browser or an emulator.',
          ask: 'Do I use Playwright MCP, on the test environment?',
          tip: 'say which environment it can use and with which test accounts. It never tests in production.',
          options: [
            { say: 'Yes, on the test environment.', next: true, lead: 'I opened the app, read a text and saved a capture: it works.' },
            { say: 'With none for now.', next: true, lead: 'Then whatever is not automated will reach you as a list of steps, so you can test it. It can be connected later.' },
          ],
        },
        {
          tab: 'Generate',
          text: 'This is what I am going to create:',
          rows: (s) => [
            ['`.qa/`', 'The configuration, the decisions you made and the indexes I will read'],
            ['`CLAUDE.md`', 'A block of rules at the end. What you already had does not change', '', '', s.diff],
          ],
          code: (s) => s.diff && [['', '  …what you already had…'], ['add', '+ <!-- agentic-testing:start -->'], ['add', '+ Testing flow rules'], ['add', '+ <!-- agentic-testing:end -->']],
          ask: 'Do I generate it?',
          tip: 'before touching a file that already exists, it shows you what changes and waits for your OK.',
          options: [
            { say: 'Yes, go ahead.', next: true },
            { say: 'Show me what changes in CLAUDE.md.', set: 'diff', answer: 'It only adds the block between the two markers:' },
          ],
        },
      ],
      end: {
        title: 'Your project is ready',
        rows: [['Configuration and decisions', '`.qa/`'], ['Rules for the agent', '`CLAUDE.md`, or `.cursor/rules/` in Cursor']],
        note: 'Push it to the repo. The rest of the team only has to install the plugin: nobody answers these questions again.',
      },
    },

    {
      id: 'ticket', name: 'Test a ticket', when: 'The most common: from the ticket to the tests',
      steps: [
        {
          tab: 'Analysis', title: 'Give it the ticket', say: 'Analyze PROJ-123 and follow the agentic testing flow.',
          where: 'The number is enough. If you do not use a tracker, paste the text of the requirement.',
          text: 'I read the ticket “Coupons at checkout”. I separated what it says from what I assumed:',
          rows: (s) => [
            ['The ticket says', '4 acceptance criteria'],
            ['I assume', s.aviso ? 'An expired coupon shows a warning and keeps the total' : 'An expired coupon keeps the total', '', '', s.aviso],
            ["I don't know", 'Can the coupon be combined with a promotion?', '', '', s.duda],
          ],
          ask: 'Do you approve the analysis so we move on to the plan? Or do you answer the questions first?',
          tip: 'read first what it assumed and what it does not know. That is where misunderstandings show up, and now they are cheap to fix.',
          options: [
            { say: "They can't be combined. The rest is fine, approved.", next: true },
            { say: 'An expired coupon also shows a warning.', set: 'aviso', answer: 'I corrected it in the analysis. I still need your answer about promotions:' },
            { say: "I don't know, I have to ask.", set: 'duda', answer: "I'll wait. I won't fill in that answer myself:" },
          ],
        },
        {
          tab: 'Plan', ids: true,
          text: 'I wrote the scenarios, each with the way I propose to test it:',
          rows: (s) => [
            ['CP-01', 'A valid coupon lowers the total', 'automate', 'auto'],
            ['CP-02', cp02(s), s.m2 ? 'manual-agent' : 'automate', s.m2 ? 'agent-way' : 'auto', s.m2],
            ['CP-03', 'The coupon opens from the notification', 'manual-agent', 'agent-way'],
            ['CP-04', 'The payment is confirmed by fingerprint', 'manual-human', 'me'],
            s.usado && ['CP-05', 'An already used coupon is not applied', 'automate', 'auto', true],
          ],
          ask: 'Do you approve the plan and the routes? Does any tag, scenario or route change?',
          tip: 'the “route” is how each scenario is tested: with an automated test, by the agent on the app, or by you. You decide it.',
          options: [
            { say: 'Approved.', next: true },
            { say: "Test CP-02 by hand, don't automate it.", set: 'm2', answer: 'Done. I will test CP-02 on the app:' },
            { say: 'One is missing: a coupon that was already used.', set: 'usado', answer: 'I added CP-05:' },
          ],
        },
        {
          tab: 'Approach',
          text: 'Before writing code, this is how I plan to do it:',
          rows: (s) => [
            ['I automate', ['CP-01', !s.m2 && 'CP-02', s.usado && 'CP-05'].filter(Boolean).join(', ')],
            ['New file', s.pagos ? '`tests/e2e/payments/coupons.spec.ts`' : '`tests/e2e/checkout/coupons.spec.ts`', '', '', s.pagos],
            ['I reuse', 'The test cart that is already in your repo'],
          ],
          ask: 'Do we proceed with this implementation?',
          tip: 'there is no code yet. This is the moment to say where things go or what to use.',
          options: [
            { say: 'Yes, proceed.', next: true },
            { say: 'Put it in the payments folder.', set: 'pagos', answer: 'Changed. If your team always does it this way, tell me and it becomes a rule:' },
          ],
        },
        {
          tab: 'Code', ids: true,
          text: 'I wrote the tests and ran only those:',
          rows: (s) => [
            ['CP-01', 'A valid coupon lowers the total', 'green', 'ok'],
            !s.m2 && ['CP-02', cp02(s), 'green', 'ok'],
            s.usado && ['CP-05', 'An already used coupon is not applied', 'green', 'ok'],
          ],
          ask: 'Do you approve the diff so I pass it to the reviewer?',
          tip: 'open the changes in your editor and read them as if a teammate had written them.',
          options: [
            { say: 'Approved.', next: true },
            { say: 'There is an extra comment, remove it.', set: 'coment', answer: 'Removed. I ran them again and they are still green:' },
          ],
        },
        {
          tab: 'Review',
          text: 'Another agent, which did not write that code, reviewed it:',
          rows: (s) => {
            const n = 2 - (s.m2 ? 1 : 0) + (s.usado ? 1 : 0);
            return [
              ['Coverage', `${n} of ${n} scenarios`],
              ['Serious problems', 'None'],
              ['Minor detail', s.nombre ? 'None: the name is already corrected' : 'The name of the CP-01 test does not say which coupon it uses', '', '', s.nombre],
            ];
          },
          ask: 'Do you accept the report? Do we re-implement anything?',
          tip: 'if it says “not-run”, it is not green: the agent could not run the tests in its environment.',
          options: [
            { say: 'I accept the report.', next: true },
            { say: 'Correct the name.', set: 'nombre', answer: 'Corrected, and reviewed again:' },
          ],
        },
        {
          tab: 'By hand', ids: true,
          text: (s) => (s.m2 ? 'I tested on the emulator what was left for me. CP-04 needs a fingerprint, so it is yours:' : 'I tested CP-03 on the emulator. CP-04 needs a fingerprint, so it is yours:'),
          rows: (s) => [
            s.m2 && ['CP-02', 'The total did not change', 'pass', 'ok'],
            ['CP-03', s.rep ? 'It opened with the coupon applied, twice' : 'It opened with the coupon applied', 'pass', 'ok', s.rep],
            ['CP-04', 'I left you the steps and what to look at', 'not-run', 'me'],
          ],
          shots: [['CP-03-02-coupon-open.png', [['Subtotal', '$50.00'], ['Coupon SUMMER10', '−$5.00', 'ok'], ['Total', '$45.00', 't']]]],
          ask: 'Do you approve the results? Do we repeat any? What do we do with each failure?',
          tip: 'look at the capture, not only at the result. It is the proof of what the agent saw: without a capture there is no “pass”.',
          options: [
            { say: 'Approved. I tested CP-04 and it passed.', next: true },
            { say: 'Repeat CP-03.', set: 'rep', answer: 'I repeated it from scratch and it passed again:' },
          ],
        },
      ],
      end: {
        title: 'The ticket is tested',
        rows: [['The scenarios and how each one is tested', '`coupons.feature` and its plan in `.qa/checkout/`'], ['The automated tests', 'In your suite, following the repo conventions'], ['The report of what was tested by hand', '`.qa/checkout/executions/`']],
        note: "You can stop at any time with “Let's stop here”.",
      },
    },

    {
      id: 'manual', name: 'Test by hand on the app', when: 'The agent uses the app like a person',
      steps: [
        {
          tab: 'Results', ids: true, title: 'Ask it to walk through the app', say: 'Run the manual regression of coupons.',
          where: 'It tests every manual scenario in that plan. For a single one: “Run CP-03 by hand”.',
          text: 'I walked through the scenarios on the emulator, on the test environment. CP-06 failed; I repeated it from scratch and it failed again:',
          rows: (s) => [
            ['CP-03', 'The coupon opens from the notification', 'pass', 'ok'],
            ['CP-06', s.esp ? 'With 2 products I expected $90.00 and the app shows $100.00' : 'The discount stays when the quantity changes', 'fail', 'bad', s.esp],
          ],
          shots: [['CP-06-03-total.png', [['2 products', '$100.00'], ['Coupon', '—', 'bad'], ['Total', '$100.00', 't bad']]]],
          ask: 'Do you approve the results? Do we repeat any? What do we do with each failure?',
          tip: 'open the captures before approving. And you decide each failure: it is a bug, or the scenario is wrong.',
          options: [
            { say: 'Approved. CP-06 is a bug.', next: true, lead: 'I noted CP-06 as a bug in the report.' },
            { say: 'What did you expect to see in CP-06?', set: 'esp', answer: 'The scenario says the discount stays when the quantity changes. In the capture, the coupon disappeared:' },
          ],
        },
        {
          tab: 'Replay',
          text: 'CP-03 can be repeated without me. If I save a replay script, next time it runs with one command: it takes less time and fewer tokens.',
          ask: 'Do I save the replay of CP-03?',
          tip: 'worth it for what you will repeat often. It does not replace an automated test: it does not join your suite.',
          options: [
            { say: 'Yes, save it.', next: true, lead: 'Saved. I ran it first, and checked that it goes red if the result changes.' },
            { say: 'What about CP-06?', set: 'q6', answer: 'Not yet: only something that passes can be saved as a replay. We can do it once it is fixed. And CP-03?' },
          ],
        },
        {
          tab: 'Another day', ids: true, title: 'A week later, you ask for the same thing', say: 'Run the manual regression of coupons.',
          where: "You don't have to remember what has a replay and what does not.",
          text: 'The replay solved CP-03, without me going through the app. I walked through CP-06 by hand: the bug is fixed.',
          rows: (s) => [
            ['CP-03', s.sin ? 'Walked by hand' : 'With the replay', 'pass', 'ok', s.sin],
            ['CP-06', 'Walked by hand', 'pass', 'ok'],
          ],
          ask: 'Do you approve the results? Do I also save the replay of CP-06?',
          tip: 'if a replay goes red, the agent walks that scenario by hand and tells you whether the app or the replay failed.',
          options: [
            { say: 'Approved. Save the one for CP-06 too.', next: true },
            { say: 'Test CP-03 by hand, without the replay.', set: 'sin', answer: 'I walked through it, and it passes too:' },
          ],
        },
      ],
      end: {
        title: 'Tested, and ready to repeat',
        rows: [['The reports, with the date and app version', '`.qa/checkout/executions/`'], ['The replay scripts', '`.qa/checkout/replays/`']],
        note: 'You can also run the replays yourself, without spending tokens. The command is in `.qa/integrations/device.md`.',
      },
    },

    {
      id: 'red', name: 'Understand a red test', when: 'Know whether the app or the test failed',
      steps: [
        {
          tab: 'A bug', title: 'Ask for a diagnosis, not a fix', say: 'The CP-01 test broke. Diagnose the red.',
          where: 'First you need to know what failed. If you ask to turn it green, a bug can end up hidden.',
          text: 'I ran only that test and it failed again. The test is fine: the app is the one that does not comply.',
          rows: [
            ['It expected', 'Total $45.00, with the coupon applied'],
            ['It shows', 'Total $50.00'],
            ['What fails', 'The app (`system-defect`)'],
            ['I propose', 'Opening a bug and leaving the test red'],
          ],
          shots: [['CP-01-failure.png', [['Subtotal', '$50.00'], ['Coupon SUMMER10', '$0.00', 'bad'], ['Total', '$50.00', 't bad']]]],
          ask: 'Do you confirm the class and the action? Without this, no code or Gherkin is touched.',
          tip: 'compare what it expected with what it shows. With that, you decide which one is right.',
          options: [
            { say: 'Confirmed, it is a bug.', next: true, lead: 'The test stays red until the app is fixed.' },
            { say: 'Change the test so it passes.', set: 'no', answer: 'That would hide the bug, so I will not do it. If the requirement is what changed, tell me and we correct the scenario.' },
          ],
        },
        {
          tab: 'An old test', title: 'Now, a different red', say: 'CP-02 failed too. Diagnose it.',
          where: 'The same sentence works for any red test.',
          text: 'This time the app works. The “Apply” button is now called “Use coupon”, and the test looks for the old name.',
          rows: [['What fails', 'The test (`test-defect`)'], ['I propose', 'Changing one line:']],
          code: [['del', "- getByRole('button', { name: 'Apply' })"], ['add', "+ getByRole('button', { name: 'Use coupon' })"]],
          ask: 'Do you confirm the class and the action? Without this, no code or Gherkin is touched.',
          tip: 'the fix has to be small and must not change what the test checks.',
          options: [
            { say: 'Confirmed, fix it.', next: true },
            { say: 'Are you sure the app works?', set: 'seg', answer: 'I walked through the scenario by hand and the app works: the expired coupon keeps the total. The only old thing is the button name in the test.' },
          ],
        },
        {
          tab: 'Fix',
          text: 'I changed that line and CP-02 is green. The `.feature` was not touched.',
          ask: 'Do you approve the heal? Do you want a review of the patch?',
          tip: '“heal” is that minimal fix. If it ever changes what the test expects, reject it.',
          options: [
            { say: 'Approved, no review.', next: true },
            { say: 'I want a review.', set: 'rev', answer: 'Another agent reviewed it: nothing to point out. The `.feature` was not touched.' },
          ],
        },
      ],
      end: {
        title: 'Every red, with its cause', head: 'What it can propose',
        rows: [['The app fails', 'Opening a bug. The test stays red'], ['The test fails', 'A minimal fix in the test'], ['The scenario is wrong', 'Correcting it in the plan'], ['The environment failed', 'Fixing it and repeating'], ['It is not clear', 'Nothing: it shows you the evidence and you decide']],
        note: 'Did many fail together? Ask: “Group the failures of this run by cause”. You decide once per group.',
      },
    },

    {
      id: 'report', name: 'Report the results', when: 'In your test manager, in Jira or in a file',
      steps: [
        {
          tab: 'Connect', title: 'Ask for it when you need it', say: 'Report the coupons execution in the test manager.',
          where: 'Any test manager works. It is optional: if you do not use one, the reports stay in your repo.',
          text: 'There is no test manager connected to this project yet.',
          ask: 'Which one does your team use, and how do I access it?',
          tip: 'do not paste passwords in the chat. The name of the variable where the key is stored is enough.',
          options: [
            { say: "It has an API. Here's the documentation.", next: true, set: 'api', lead: 'Connected. I checked it by reading the list of cases, without writing anything.' },
            { say: 'It only lets you import files.', next: true, set: 'csv', lead: 'Then I prepare the file with the columns it asks for, and you import it.' },
          ],
        },
        {
          tab: 'Preview',
          text: 'I start with a single case, so you can see how it looks. This is exactly what I am going to write:',
          rows: (s) => [
            ['Case', s.tit ? '[Checkout] CP-03 · The coupon opens from the notification' : 'CP-03 · The coupon opens from the notification', '', '', s.tit],
            ['Result', 'Pass'],
            ['Version', '2.8.1, on the test environment'],
          ],
          ask: 'Shall I write it? (yes / no / change X)',
          tip: 'nothing has left your machine yet. Your OK is only valid for the text you are looking at.',
          options: [
            { say: 'Yes.', next: true },
            { say: 'Add “Checkout” to the title.', set: 'tit', answer: 'It would look like this:' },
          ],
        },
        {
          tab: 'Publish',
          text: (s) => (s.api ? 'Done, it is case C-1042. Look at it in the tool.' : 'I generated the file with that case. Import it and tell me how it looks.'),
          ask: 'Does it look right? Do I prepare the rest?',
          tip: 'this first case is the trial. If something is out of place, it gets corrected before loading the rest.',
          options: [
            { say: 'It looks right. Continue with the rest.', next: true },
            { say: 'The version goes in another field.', set: 'campo', answer: 'Corrected in that case, and noted for the next ones.' },
          ],
        },
      ],
      end: {
        title: 'Reported, with your approval',
        rows: [['How your test manager is used', '`.qa/integrations/test-manager.md`'], ['The key of each case', 'In the plan, so it is not duplicated next time']],
        note: 'It can also comment on a ticket or create a bug: “Document this in Jira”. It always shows you the text first.',
      },
    },
  ],

  say: {
    title: 'Sentences to keep at hand',
    lede: 'They are examples: you can say it in your own words.',
    list: [
      ['Set up the project', 'Set up the project for agentic testing.'],
      ['Test a ticket', 'Analyze PROJ-123 and follow the agentic testing flow.'],
      ['Test by hand', 'Run CP-03 by hand.'],
      ['Repeat without the agent', 'Save the replay of CP-03.'],
      ['Understand a red', 'This test broke. Diagnose the red.'],
      ['Sort many failures', 'Group the failures of this run by cause.'],
      ['Report', 'Document this in <destination>.'],
      ['Change a rule', "Let's change the decision on <topic>."],
      ['Stop', "Let's stop here."],
    ],
  },
  docs: {
    title: 'If you need the detail',
    lede: 'It is in the guide on the site.',
    list: [
      ['{{SITE}}en/guide/what-if', 'What to do if…', 'Something did not go as you expected'],
      ['{{SITE}}en/guide/steps', 'Step by step', 'What each phase checks and produces'],
      ['{{SITE}}en/guide/defects', 'Defect classes', 'How what failed gets decided'],
      ['{{SITE}}en/guide/glossary', 'Glossary', 'What each term means'],
    ],
  },
  foot: 'Agentic Testing, by Tomas Sueldo. [License](https://github.com/{{ORIGIN}}/blob/main/LICENSE)',
};
