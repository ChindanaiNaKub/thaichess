const TITLE_PATTERN = /^(feat|fix|perf|refactor|docs|test|chore|build|ci|style|revert)(\([a-z0-9][a-z0-9._/-]*\))?!?: \S.{0,99}$/;

export function isConventionalPrTitle(title) {
  return typeof title === 'string' && TITLE_PATTERN.test(title);
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  const title = process.env.PR_TITLE ?? '';
  if (!isConventionalPrTitle(title)) {
    console.error(`PR title must use Conventional Commits, e.g. "fix(studies): localize visibility labels". Got: ${JSON.stringify(title)}`);
    process.exit(1);
  }
}
