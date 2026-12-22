# Release Notes

## 2.0.1

- Fixed: the index "View" link used `DropdownTrigger`, which Nova 5 does not have (an unknown element; Vue warns in
  development). It is a `Button variant="link"` now, as in Nova 5's own BooleanGroup field.

## 2.0.0 (unreleased)

- Requires PHP 8.2+, Laravel 12 or 13 and Nova 5.
- Fixed (#4): options with numeric keys (IDs, years) broke the form (their names were sent as numbers);
  options set in `dependsOn()` are now rebuilt whenever the field is synced.
- Fixed (#3): options and groups keep the order you give them (JavaScript sorted numeric group keys).
- Fixed: `options()` only calls a `Closure` (a list such as `['Str', 'upper']` was called as a callable).
- Fixed: the stored value is no longer mutated by the form; a JSON string value (no cast) is read.
- Uses laravel-nova-ui's `Checkbox` and `Button` (Nova 5); "Toggle All" is hidden when readonly.
- Does not rely on Nova's `Collection::isAssoc` macro.
- Build: Vite 8 instead of Laravel Mix.
- Tests: PHPUnit (field, on a Nova stub), JSDOM tests of the built field with the real laravel-nova-ui, CI.
- The Nova Composer repository is now `https://nova.laravel.com`.
