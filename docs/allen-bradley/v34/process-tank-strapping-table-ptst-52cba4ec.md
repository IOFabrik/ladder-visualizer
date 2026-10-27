# Process Tank Strapping Table (PTST)

Logix Designer v34 · instruction

The Process Tank Strapping Table (PTST) instruction calculates the volume of product in an upright cylindrical tank, given the level of the product and the tank calibration table.

This information applies to the ControlLogix 5380P and 5580P controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | documented | Function Block Diagram |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-2 | table-6 |
| FBD | unspecified | table-2 | table-6 |
| ST | instruction | table-2 | table-6 |

## Source syntax

**ST**

```text
PTST(PTST_tag, Cfg_CalTbl);
```

| PTST argument | Position | Matching source fields |
| --- | --- | --- |
| PTST_tag | 1 | No documented matching type/role |
| Cfg_CalTbl | 2 | table-2 row 2 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Configuration Operands — operands (table-2)

Language: shared or unspecified; form: unspecified; instruction: PTST.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| PlantPAx Control | P_TANK_STRAPPING_TABLE | tag | Data structure required for proper operation of instruction. |
| Cfg_CalTbl | P_STRAPPING_TABLE_ROW | tag | Tank calibration table, level to volume. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| PlantPAx Control | unknown | unknown | unknown | not stated | — | — |
| Cfg_CalTbl | unknown | unknown | unknown | not stated | — | — |

<a id="table-6"></a>

### P_STRAPPING_TABLE_ROW Structure — members (table-6)

Language: shared or unspecified; form: unspecified; instruction: PTST; structure: P_STRAPPING_TABLE_ROW.

| Members | Data Type | Description |
| --- | --- | --- |
| Major | REAL | Number of major units (feet, meters). Valid = 0.0 to maximum positive float. |
| Minor | REAL | Number of minor units (inches, centimeters, or millimeters). Valid = 0.0 to maximum positive float. |
| Volume | REAL | Tank volume (oil barrels, gallons, liters) at given level (feet, inches). Valid = 0.0 to maximum positive float. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Major | unknown | unknown | unknown | not stated | — | Valid = 0.0 to maximum positive float. |
| Minor | unknown | unknown | unknown | not stated | — | Valid = 0.0 to maximum positive float. |
| Volume | unknown | unknown | unknown | not stated | — | Valid = 0.0 to maximum positive float. |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixing numeric data types within an instruction. See Data Conversions.
- Shared / unspecified: Public members are standard, visible tag members that are programmatically accessible. Private, hidden members are used in HMI faceplates and are not programmatically accessible. Private members are listed in separate tables after public members.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `374795.htm` — SHA-256 `2ab5b9cfc06fcd9ce406d17268638bfae44746e9b3f55e7de9feea6770370680`
  - Instruction Set → PlantPAx instructions → Process Tank Strapping Table (PTST)
- `374812.htm` — SHA-256 `c69d420e56eb2f0ba9e31120f1222103aa2bee687864f644bb5d967357df8e91`
  - Instruction Set → PlantPAx instructions → Process Tank Strapping Table (PTST)
- `374813.htm` — SHA-256 `3485de16177664580ee63911ea002dbc30938903b7c7255c59e8ae8da0358519`
  - Instruction Set → PlantPAx instructions → Process Tank Strapping Table (PTST)
