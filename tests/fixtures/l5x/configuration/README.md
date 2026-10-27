# Motion and message export evidence

`motion-message-v34.L5X` is a **composite test envelope**, not a standalone Studio
export. Its eight Tag bodies are copied from the v34.01 SDK exports in AB-samples;
only the XML declarations, line endings, and containing Controller envelope were
changed. `sources.json` records the repository commit, paths and SHA-256 hashes of
the original files. Group references and axis lists are unchanged; some references
therefore point to tags outside this reduced fixture.

The 367 attributes cover AXIS_VIRTUAL, AXIS_SERVO, AXIS_SERVO_DRIVE,
MOTION_GROUP, COORDINATE_SYSTEM (Cartesian and SCARA Independent), and MESSAGE.
Tests in `l5x-configuration.test.ts` use this evidence through the public API.
Additional test mutations exercise future attributes and DefaultData owners; they
are robustness cases, not claims that Studio exports those shapes.

This directory is separate from the schema-derived v33–v35 manifest fixtures.
The current v34 XSD omits actual exported fields, including AxisUpdateSchedule,
the motion group's Alternate1UpdateMultiplier/Alternate2UpdateMultiplier, and
coordinate-system orientation fields. These attributes are intentionally retained.
`test:schema` validates the existing schema corpus, not this export-derived fixture;
the parser tests validate this fixture without claiming XSD conformance.

The broader inspected v34 corpus contains 303 configuration records with 7,372
attributes: 146 axes, 29 coordinate systems, 25 motion groups, and 103 messages.
Its coordinate types are Cartesian, Delta, Articulated Independent, Articulated
Dependent, and SCARA Independent. It contains no AXIS_CONSUMED, AXIS_GENERIC,
AXIS_GENERIC_DRIVE, or AXIS_CIP_DRIVE examples, no configuration DefaultData,
and no real hardware module associations. This is a coverage limit, not a parser
allowlist. Standalone Tag-target exports and other Studio releases need additional
export evidence.
