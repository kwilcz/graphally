---
name: architecture-diagram
description: Draws software and cloud architecture diagrams with graphally and the official Azure and AWS icons - services, networks (VNets, subnets, private endpoints, peering), trust boundaries and the flows between them, from a description or from the code. Use for an architecture diagram, a solution design figure or a network picture.
---

# Architecture diagram

graphally draws this; this skill routes to it.

1. Load the graphally skill and follow its workflow. Where skills are not loaded by name, read
   `../graphally/SKILL.md` beside this folder; its scripts are in `../graphally/scripts/`.
2. Before designing, read graphally's `references/design.md` (what every figure holds and how
   to find its form). For a figure of where things run (a cloud estate, a network, anything with
   on-premises or third parties), also read the opening of `references/network.md`: its zones and crossings.
   The rest of `references/network.md` and `references/icons.md` are lookups: search them for a
   technique or an icon name when the build needs one.
3. Draw what the user typed with the command or described in the conversation. When the
   components, where they run or how they connect are missing, read the code or the infrastructure
   definitions, or ask.

If graphally is not installed, say so and give the install steps at
https://github.com/kwilcz/graphally#install-for-your-agent; do not draw it another way.
