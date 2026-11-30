// The `server-only` package intentionally has no runtime API — importing it
// makes the bundler fail the build if this module ever leaks into a client
// component. It ships without its own type declarations.
declare module 'server-only';
