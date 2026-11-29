/* Puzzle Dojo — Learning Framework, Interview Guide, Cheat Sheet & Technique Taxonomy */
window.PD_GUIDE = {
  framework: [
    {
      step: '1. Understand',
      title: 'Restate the rules & constraints',
      detail: 'Read carefully and list what is given, what is allowed, and what the exact goal is. Most puzzle mistakes come from assuming a constraint that is not actually stated (or missing one that is).'
    },
    {
      step: '2. Clarify',
      title: 'Ask sharp questions aloud',
      detail: 'In an interview, confirm edge cases: Can ropes burn unevenly? Are weights reusable? Can prisoners communicate beforehand? Asking shows structured thinking and often uncovers the intended mechanism.'
    },
    {
      step: '3. Small cases',
      title: 'Shrink N to 1, 2, 3, or 4',
      detail: 'Never start with N = 100 or 1000. Solve N = 1, 2, 3 by hand. Small cases expose hidden structure, invariants, and base cases almost immediately.'
    },
    {
      step: '4. Pattern / Invariant',
      title: 'Hunt for what stays constant or repeats',
      detail: 'Look for parity (even/odd), coloring, symmetry, monotonic progress, or information gain per step (bits / ternary outcomes). Ask: how much information does one test yield?'
    },
    {
      step: '5. Generalize',
      title: 'Lift the pattern to arbitrary N',
      detail: 'Turn your small-case rule into an induction, a closed-form formula, a recursive relation, or a worst-case minimax tree.'
    },
    {
      step: '6. Verify',
      title: 'Stress-test boundaries & worst cases',
      detail: 'Check N = 0, N = 1, ties, adversarial inputs, and whether your solution violates any constraint. Confirm optimality (information lower bound vs construction).'
    },
    {
      step: '7. Communicate',
      title: 'Present the insight before the arithmetic',
      detail: 'Lead with the core idea ("Each weighing gives 3 outcomes, so k weighings distinguish at most 3^k states"), then walk through the concrete steps cleanly.'
    }
  ],

  interviewTips: [
    {
      title: 'Think aloud continuously',
      body: 'Silence looks like being stuck. Narrate your hypotheses ("If I split 8 balls into 4 vs 4, I waste one outcome; let me try 3 vs 3 vs 2 instead"). Interviewers grade your reasoning trajectory, not just the final number.'
    },
    {
      title: 'Use information theory as a compass',
      body: 'Whenever a puzzle asks for the minimum number of tests, races, or weighings, compute the information bound first: log2(N) for yes/no tests, log3(N) for a two-pan balance scale. This tells you what is mathematically possible.'
    },
    {
      title: 'State assumptions explicitly',
      body: 'For Fermi estimation or lateral thinking puzzles, state reasonable round numbers ("Assume 300M population, ~80-year lifespan") so the interviewer can follow or adjust your baseline.'
    },
    {
      title: 'Invert the problem when forward search explodes',
      body: 'In games, pirate bargaining, and path problems, start from the final winning state or the last actor and work backwards.'
    }
  ],

  cheatSheet: [
    {
      title: 'Series & Sums',
      items: [
        '1 + 2 + ... + n = n(n + 1) / 2',
        '1^2 + 2^2 + ... + n^2 = n(n + 1)(2n + 1) / 6',
        'Geometric sum: a(1 - r^n) / (1 - r); infinite (|r| < 1): a / (1 - r)',
        'Sum of first n odd numbers = n^2'
      ]
    },
    {
      title: 'Counting & Combinatorics',
      items: [
        'nCr = n! / (r!(n - r)!) — choosing r items without order',
        'Grid paths from (0,0) to (m,n) using right/down steps: (m + n)Cm',
        'Handshakes / pairs among n people: n(n - 1) / 2',
        'Maximum regions by n lines in a plane: n(n + 1)/2 + 1'
      ]
    },
    {
      title: 'Probability & Expected Value',
      items: [
        'Linearity of expectation: E[X + Y] = E[X] + E[Y] (holds even if dependent!)',
        'Geometric wait time: if trial succeeds with p, expected trials = 1 / p',
        'Bayes rule: P(A|B) = P(B|A)P(A) / P(B)',
        'Complement trick: P(at least one) = 1 - P(none)'
      ]
    },
    {
      title: 'Information Bounds',
      items: [
        'Binary test (alive/dead, yes/no): k tests distinguish up to 2^k states',
        'Balance scale (left heavy, right heavy, balanced): k weighings distinguish up to 3^k states',
        'With unknown heavy/light direction among n coins: 3^k >= 2n + 1 (or (3^k - 3)/2 with reference)',
        '2 eggs, k drops: max floors = k(k + 1) / 2'
      ]
    },
    {
      title: 'Fermi Estimation Anchors',
      items: [
        'World population ~ 8B; India ~ 1.4B; US ~ 335M',
        'Average household ~ 2.5-4 people; lifespan ~ 75-80 yrs',
        '1 year ~ 3.15 x 10^7 sec; 1 day = 86,400 sec',
        'Standard school bus ~ 2.5m x 2.5m x 10m ~ 60 m^3; golf ball diameter ~ 4.3 cm'
      ]
    }
  ],

  techniques: {
    'binary-search': {
      name: 'Binary Search & Halving',
      signals: ['sorted order', 'threshold floor', 'logarithmic attempts', 'half at each step'],
      approach: 'Discard half the remaining search space on each probe. When failure is costly (like breaking eggs), balance the worst-case drop budget rather than blind halving.',
      example: 'Finding a duplicate/missing number or optimizing worst-case drops.'
    },
    'binary-encoding': {
      name: 'Binary Encoding',
      signals: ['power of 2', 'rats / testers', 'parallel yes/no tests', 'single round'],
      approach: 'Label items from 0 to N-1 in binary. Assign test i to inspect all items whose i-th bit is 1. The pattern of outcomes directly reads out the target index in binary.',
      example: '1000 wine bottles and 10 rats in one round.'
    },
    'divide-and-weigh': {
      name: 'Divide & Weigh (Ternary Split)',
      signals: ['balance scale', 'defective coin/ball', 'minimum weighings', '3^k'],
      approach: 'A two-pan balance has 3 outcomes (left, right, equal). Always partition candidates into 3 nearly equal groups so every outcome shrinks the remaining set by ~3x.',
      example: '8 balls in 2 weighings; 12 coins in 3 weighings.'
    },
    'pigeonhole': {
      name: 'Pigeonhole Principle',
      signals: ['guarantee at least', 'worst case', 'pairs matching', 'same count'],
      approach: 'Count the maximum items you can pick without triggering the target condition (all containers at capacity - 1), then add 1 to guarantee a collision.',
      example: 'Two people with the same number of hairs, or picking socks in the dark.'
    },
    'parity-invariant': {
      name: 'Parity & Invariants',
      signals: ['even / odd', 'checkerboard', 'impossible to reach', 'flipping states', 'last surviving'],
      approach: 'Track a quantity (sum mod 2, black-minus-white squares, XOR) that either never changes or changes predictably with every legal move. If start and goal have different invariant values, the task is impossible.',
      example: 'Mutilated chessboard, hat parity, or chameleons changing color.'
    },
    'symmetry': {
      name: 'Symmetry & Mirroring',
      signals: ['identical players', 'round table', 'pair up moves', 'equal probability'],
      approach: 'Pair states or mimic the opponent symmetrically across a center or axis to cancel complexity or secure a guaranteed win.',
      example: 'Round-table coin game (first player places center, then mirrors opponent).'
    },
    'work-backwards': {
      name: 'Working Backwards',
      signals: ['final state known', 'ultimatum game', 'multi-stage loss', 'doubling each day'],
      approach: 'Start at the ending condition (the last pirate, the final amount left, the winning square) and invert each transition step by step.',
      example: '5 pirates and 100 gold coins; doubling lily pad.'
    },
    'greedy': {
      name: 'Greedy & Exchange Argument',
      signals: ['maximize / minimize', 'resource allocation', 'scheduling', 'burning / crossing'],
      approach: 'Make the locally optimal choice at each stage, or pair extremes (e.g., send the two fastest back as torch-bearers, or shuttle bananas in optimal chunks).',
      example: 'Camel and banana puzzle; Torch and Bridge.'
    },
    'case-analysis': {
      name: 'Structured Case Analysis',
      signals: ['logical statements', 'truth-tellers & liars', 'dates / ages', 'deduction'],
      approach: 'Enumerate all feasible possibilities systematically, then eliminate any case that contradicts a clue—paying close attention to "meta-clues" like "I still do not know".',
      example: 'Alok\'s daughters\' ages; Cheryl\'s birthday; Knights and Knaves.'
    },
    'probability': {
      name: 'Probability & Conditioning',
      signals: ['chance', 'odds', 'random', 'at least one', 'Monty Hall'],
      approach: 'Write out the sample space explicitly before jumping to intuition. Watch carefully for information revealed after the initial draw (conditional probability).',
      example: 'Monty Hall, Boy/Girl paradox, Bertrand\'s box.'
    },
    'expected-value': {
      name: 'Expected Value & Linearity',
      signals: ['average number', 'expected flips', 'expected ratio', 'how many trials on average'],
      approach: 'Define states for progress toward the goal and write linear equations E[S] = 1 + sum(p * E[next]), or sum indicator expectations via linearity.',
      example: 'Expected flips for HH vs HT; boy-girl birth ratio.'
    },
    'combinatorics': {
      name: 'Combinatorics & Counting',
      signals: ['how many ways', 'paths', 'arrangements', 'triangles / squares'],
      approach: 'Avoid double counting by fixing a canonical anchor (top-left corner, step count, or degree) and using bijections or binomial coefficients.',
      example: '6x6 grid paths; squares on an 8x8 chessboard.'
    },
    'geometry': {
      name: 'Geometry & Spatial Reasoning',
      signals: ['cuts', 'circle', 'triangle', 'angle', '3D', 'area'],
      approach: 'Look for 3D cuts (cutting a cake horizontally as well as vertically), symmetry axes through missing shapes, or angular velocities.',
      example: '3 cuts for 8 cake pieces; cake with missing rectangular piece; clock hands.'
    },
    'rate-time-work': {
      name: 'Rate, Time & Relative Speed',
      signals: ['speed', 'distance', 'candles', 'hourglasses', 'ropes', 'climbing wall'],
      approach: 'Combine rates linearly (burning from both ends doubles burn rate; approaching trains add speeds). Express non-standard intervals as sums or differences of timers.',
      example: 'Burning ropes for 45 min; bee flying between two trains; snail climbing a well.'
    },
    'number-theory': {
      name: 'Number Theory & Divisibility',
      signals: ['divisors', 'factors', 'perfect squares', 'remainders', 'trailing zeros'],
      approach: 'Factorize into primes, analyze divisor counts (odd iff perfect square!), or work modulo a convenient base.',
      example: '1000 light bulbs toggled by divisors; trailing zeros of 100!.'
    },
    'lateral-thinking': {
      name: 'Lateral Thinking',
      signals: ['everyday object', 'hidden physical property', 'trick wording', 'outside the box'],
      approach: 'Question implicit assumptions: heat of a bulb, thickness/depth, geometry of covers, or non-numeric clues like "only the blind man\'s hat".',
      example: '3 bulbs and 3 switches (use heat!); blind man and pills.'
    },
    'state-search': {
      name: 'State-Space Search',
      signals: ['water jugs', 'river crossing', 'minimum moves', 'configurations'],
      approach: 'Model configurations as vertices in a graph and legal transitions as edges. Never revisit an already-seen state; use BFS mentally for shortest moves.',
      example: 'Water jug (3L & 5L -> 4L); Farmer, Wolf, Goat, Cabbage.'
    },
    'game-theory': {
      name: 'Game Theory & Winning Positions',
      signals: ['two players', 'optimal play', 'take 1..k', 'last move wins'],
      approach: 'Label positions as W (winning) or L (losing) from the terminal state backwards. A position is W if it can reach at least one L; otherwise it is L.',
      example: '21 matchsticks Nim; Race to 100.'
    },
    'induction': {
      name: 'Mathematical Induction & Recurrence',
      signals: ['for any n', 'recurrence', 'n islands / people', 'mutual knowledge'],
      approach: 'Prove the base case (n=1), then show how the n-case reduces cleanly to the (n-1)-case—common in common-knowledge and Tower of Hanoi puzzles.',
      example: 'Blue-eyed islanders; Cheating husbands; Tower of Hanoi.'
    },
    'estimation': {
      name: 'Fermi Estimation',
      signals: ['estimate', 'roughly how many', 'market sizing', 'volume / capacity'],
      approach: 'Break an unmeasurable giant quantity into 3-5 intuitive factors (population x share x frequency), round to clean numbers, and sanity-check the units and order of magnitude.',
      example: 'Golf balls in a school bus; piano tuners in Chicago.'
    },
    'bit-manipulation': {
      name: 'Bit Manipulation & XOR',
      signals: ['without extra space', 'O(1) memory', 'duplicate / unique', 'powers of 2'],
      approach: 'Use XOR cancellation (x ^ x = 0) to isolate unique elements, or bitmasks (n & (n - 1)) to clear the lowest set bit.',
      example: 'Swap without temp; single unique element; power-of-two test.'
    }
  }
};
