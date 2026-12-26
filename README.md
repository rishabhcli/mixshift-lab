# Mixshift

[Open the lab](https://mixshift-lab.netlify.app/) · [Watch the 59-second walkthrough](https://mixshift-lab.netlify.app/demo.mp4) · [Read the captions](web/captions.txt)

A student can calculate two admission rates correctly and still misread the comparison. Mixshift asks for a prediction before the student can change the mix of applications. Then it asks which conclusion the evidence supports. The two answers are recorded separately in the current tab.

![The matched mix of six graduate departments in the Berkeley case](docs/matched.png)

## Try it

1. Pick the group you think will have the higher admission rate with a common department mix. The source counts are under the chart.
2. Move the slider with the arrow keys or select **Match both**. Each width represents a department's share of applications. The colored height is its admission rate. The width changes while the height stays fixed.
3. Compare the original and matched results. Choose an explanation to see the reasoning. Try the bus case before assuming every comparison reverses.
4. **Export notes** downloads a plain text file with first attempts. Reset or reload clears the session. The application has no accounts, data server or analytics of its own.

## Check the calculation

The six largest Berkeley graduate departments in 1973 admitted 1,198 of 2,691 male applicants and 557 of 1,835 female applicants. The table uses the historical categories. It does not establish whether any decision was fair.

At 0%, each group uses its own department weights. Department A accounts for 825 of 2,691 applications from men and 108 of 1,835 from women. At 100%, both use 933 of 4,526 for A. Every other department gets its own pooled share in the same way. Intermediate positions interpolate between the original and pooled weights.

Multiply each department's observed admission rate by its current weight and add the results for each group. The original rates are 44.5% and 30.4%. The matched rates are 38.7% and 43.0%. The gap crosses zero at about 76.86% adjustment. Calculations use full precision before rounding the displayed rates and gaps separately.

This is an example of a reversal under standardization. Four of the six departments have higher rates for women, so this comparison does not reverse in every department. The synthetic free throw case illustrates the stricter form of Simpson's paradox.

## Evaluation

The practice cases use invented data. Free throws reverse, the bus gap shrinks without reversing, and the exam scores tie. This gives an instructor a way to spot a strategy of guessing a reversal every time. The tests check arithmetic and interface behavior. No learner outcomes have been measured.

A classroom study could randomly assign students to a static table or the interactive version. Both groups would then answer an unseen question with new labels. Score the direction and the explanation separately. A week later, repeat with a different case to check retention.

## Run and test

The files in `web/` are static. From the repository root, run `npx --yes serve web -l 4186` and visit `http://localhost:4186`. No production dependencies or API keys are needed.

- `node --test` runs the model tests, including reconstruction of all 24 source cells and 101 slider positions for each case.
- For browser QA, run `npm install --no-save --package-lock=false playwright` and `npx playwright install chromium`, then `node qa/browser.cjs http://localhost:4186/`. The same command accepts the live site URL. Set `SHOTS` to an existing directory to save screenshots.
- The QA script checks four viewport sizes, keyboard input, the 77% near-tie, all four completed cases, reset and downloaded notes. On Netlify, an inline script inside the host's badge iframe is blocked by the content policy. The test prints that warning separately from application failures.

## Sources and tools

[R data documentation](https://stat.ethz.ch/R-manual/R-devel/library/datasets/html/UCBAdmissions.html) · [CSV mirror](https://vincentarelbundock.github.io/Rdatasets/csv/datasets/UCBAdmissions.csv) · [Bickel, Hammel and O'Connell, Science (1975)](https://doi.org/10.1126/science.187.4175.398).

A ChatGPT coding agent generated the code, tests and project materials. The lab calculates every result locally in JavaScript. The walkthrough uses screen captures of the deployed app with captions.
