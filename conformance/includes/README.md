# Includes (spec §2, 0.7.3)

`main.yaml` resolved is `main.yaml.expected` (canonical JSON): each object that is exactly `{$include: <path>}` is the
document at that path, relative to the including file, with its own includes resolved (`agents/title.yaml` includes
`style.yaml` beside it). `cycle-a.yaml` (through `cycle-b.yaml`) and `missing.yaml` fail. `not-a-path.yaml` resolves
(an `$include` that isn't a string is an ordinary member) but isn't a valid harness.
