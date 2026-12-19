# Local studio prototypes

Build with `npm run build` and serve `out` over HTTP. The routes below use the existing city hash router.

- `#city/interview-ace/1/read` opens the candidate walkthrough. Choose Hiring team for role setup and a sample review. The three station buttons reveal notes. Open pilot goes to the external product.
- `#city/experience/2/read` opens Automotive & Discovery. Choose a sign, use the left and right arrows on a sign or follow Start drive and Next stop. The adjacent floors still open the usual briefs.

Both views use native modal dialogs with a text alternative. Escape exits to the city. The game loop pauses while a studio is open. Both components are loaded on demand. Reduced motion removes the scene transitions.

## Content and assets

The source records are `interview-ace` and `park-plus-discovery` in `lib/data.ts`. Keep product examples distinct from measured results. The technical coaching report and the behavioral prompt illustrate separate examples. No microphone, camera, sign-in or request to the pilot is needed to preview them.

The InterviewAce WebP assets are excerpts from the local interview-platform project's test-results captures. The practice question and Maya graphic come from landing-desktop. The coaching, role and review examples use alignment-practice-report, workspace-hiring-role-form and alignment-hiring-candidate-report at 1440 and 320 widths. The reviewer excerpt excludes the applicant's identity. The mobile practice layout uses the same question and follow-up as the original.

The Park+ skyline and route are illustrations. The coupe is a transparent render of the existing sport body in components/city/coachwork.ts. The stops represent the analysis, collaborative redesign and reported daily bookings. They do not depict a Park+ interface or intermediate conversion data.

## Extending the pattern

For another project, choose a real input and a corresponding output, then adapt the same three stations. For another internship, select one documented user problem, one decision the intern influenced and one attributable outcome. Keep company and period visible. Where there is no approved screenshot, use a labelled illustration. Preserve links, floor navigation, keyboard access and a text alternative.

## Verification

With Playwright and Chrome installed, serve the export at http://127.0.0.1:3141/ or set CITY_URL to its local root. Run `node tests/interview-studio.cjs` and `node tests/test-drive.cjs`. The latter accepts a PREVIEW directory for screenshots.
