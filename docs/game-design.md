# ZURTA — Game Design Document (v1.0)

## Concept
**ZURTA!** (*Зур. Таа. Инээлд.* / *Draw it. Guess it. Laugh together.*) is a browser-based multiplayer party game built around imagination and funny misunderstandings rather than artistic skill.

## Modes
### Mode A: Classic Draw & Guess (MVP)
- **Players:** 3–10 per room (default 5 max)
- **Rounds:** 3–10 (default 5)
- **Draw Timer:** 45–90 seconds (default 60s)
- **Word Choices:** 3 choices per turn
- **Hints:** Up to 2 hints (category + first letter)

#### Scoring
- **Guesser:** `max(100, 1000 - 15 * elapsedSeconds)`
- **Drawer:** `+100` per correct guesser, `+200` all-guessed bonus (capped per round, reduced slightly per hint revealed)

### Mode B: Telephone Drawing (Planned — Phase 4)
- Draw → Describe → Draw → Describe chain with group reveal & fun awards.
