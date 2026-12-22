# Random Password Generator

**Live site: https://praful-hobbies.github.io/RandomPasswordGenerator/**

[![Password generator showing a password on lock tumblers](docs/screenshot.png)](https://praful-hobbies.github.io/RandomPasswordGenerator/)

Makes strong random passwords in the browser. Nothing is saved or sent anywhere.

- **Random:** 8 to 40 characters. Choose small letters, capitals, numbers and symbols, and leave out look-alikes such as `0` and `O`. Every kind you choose appears at least once.
- **Words:** 3 to 8 random words that are easier to remember and type
- **PIN:** 4 to 12 digits
- Shows how strong the password is
- Recent passwords, kept only until the page is closed or reloaded
- Uses the browser's secure random generator (`crypto.getRandomValues`), not `Math.random`
- Copy with one click, works with a keyboard and on phones

Built with plain HTML, CSS and JavaScript. No build step: open `index.html`, or push to `master` and GitHub Pages publishes it.

The words come from the [EFF Large Wordlist](https://www.eff.org/dice) (CC BY 3.0 US). The font is [Atkinson Hyperlegible](https://www.brailleinstitute.org/freefont/) (SIL Open Font License), chosen because similar characters are easy to tell apart.
