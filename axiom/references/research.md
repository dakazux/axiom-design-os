# Finding out, before and after

## Before
Cheapest first: search terms and support messages the client already has, reviews
of competitors (what do people complain about?), then five short conversations
about the last time they did the thing. Ask what happened, not what they would like.
Write each finding as *seen by whom, how often, what it changes*. If it changes
nothing, drop it. Mark assumptions as assumptions.

## Rehearse the task, then compare variants
`node scripts/rehearse.mjs task.json <page> [variant...]` does one task under seven
conditions: thumb, bad signal, 320px, keyboard only, by role and name only, reduced
motion, and in a hurry: every tap twice, then away and back with the form filled in. It
reports where each got stuck, taps, key presses and screens scrolled. With
several files it says which needs less effort. It repeats exactly, so run it after every
change. Example: `examples/workshop/task.json` in the AXIOM repository. A difference of
one tap is noise.

## Walkthrough with simulated visitors
A cheap rehearsal, useful for finding dead ends. It is **not** user research. In the
Agent A/B study simulated shoppers were more goal-directed and took fewer steps
than real ones, so they will miss boredom, distrust and wandering.

1. Write 3-5 visitors from real facts: situation, goal, limits. "One hand, bright
   sun, bike in the other, has 2 minutes" beats "Ayşe, 34, likes coffee".
   Include one screen reader or keyboard user and one person in a second language.
2. Give each to a fresh subagent with the URL, a browser and the goal only. Never
   the intended path, never your opinion.
3. Each logs: steps, first hesitation, wrong turns, where they would leave, whether
   the goal was reached, what they believed would happen before each tap.
4. Fix what two or more hit, or what blocked one completely.

Report it as "simulated walkthrough, 4 visitors", never as "users said" and never
as a percentage. Do not run it against live sites that are not yours, and never
submit real orders or messages.

## After launch
One question, one measure, one date. Prefer task success and time to first value
over time on page. A/B tests need enough traffic; below that, watch five people.
