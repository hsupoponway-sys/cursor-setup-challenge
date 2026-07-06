# cursor-saas-research-workflow

## Tools Installed
- Cursor IDE
- Claude Code extension
- Codex extension

## Steps Completed
1. Installed Cursor IDE
2. Installed and logged into the Claude Code extension
3. Installed and logged into the Codex extension
4. Created a public GitHub repository
5. Opened the repository in Cursor
6. Created this README.md file
7. Committed and pushed changes to GitHub

## Issues & Solutions
- Tried to clone the repository using the Command Palette ("Git: Clone") but the option wasn't available/working as expected.
- Tried cloning manually through the integrated terminal using `git clone`, but ran into errors and couldn't get it working even after checking tutorials.
- Solved it by using an AI agent (Claude Code) inside Cursor to clone the repository for me. This worked successfully and let me continue with the rest of the setup.

## Research Phase - LinkedIn Organic Content Strategy for B2B SaaS

I chose this topic because LinkedIn is the platform I already use daily to learn about B2B SaaS. I follow practitioners and absorb strategy through scrolling, rather than reading articles or listening to podcasts separately. Studying how these people actually structure and grow their content also directly supports future ABM work I want to build, like identifying high-follower decision-makers in specific industries (e.g. healthcare CEOs with 15K+ followers) as warm targets for outreach.

I identified 10 genuine practitioners, founders and operators who run real B2B SaaS companies and grow them through their own LinkedIn content, not commentators who only write about strategy secondhand. Each was checked for posting consistency, real documented results (revenue, follower growth, or pipeline tied to their content), and original thinking rather than recycled advice. Full source list and reasoning in /research/sources.md.

Collected 150 posts total (15 per person) across all 10 profiles using an automated pipeline built with Codex + the Apify LinkedIn Post Scraper API (harvestapi/linkedin-post-search), with zero scrape failures. Posts are organized per-person in /research/linkedin-posts/, each file including post date, full text, engagement numbers, and the original URL. The collection script itself is included at /scripts/collect-linkedin-posts.mjs for full reproducibility. No YouTube/podcast transcripts included — all 10 experts' primary channel is LinkedIn; will revisit if a strong podcast appearance surfaces
