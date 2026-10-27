# Process Tank Strapping Table (PTST)

Logix Designer v38 · instruction

The Process Tank Strapping Table (PTST) instruction calculates the volume of product in an upright cylindrical tank, given the level of the product and the tank calibration table.

This information applies to CompactLogix 5380P, ControlLogix 5580P, and ControlLogix 5590P controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | documented | Function Block Diagram |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1 | table-5 |
| FBD | unspecified | table-1 | table-5 |
| ST | instruction | table-1 | table-5 |

## Source syntax

**ST**

```text
PTST(PTST_tag, Cfg_CalTbl);
```

| PTST argument | Position | Matching source fields |
| --- | --- | --- |
| PTST_tag | 1 | No documented matching type/role |
| Cfg_CalTbl | 2 | table-1 row 2 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Configuration Operands — operands (table-1)

Language: shared or unspecified; form: unspecified; instruction: PTST.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| PlantPAx Control | P_TANK_STRAPPING_TABLE | tag | Data structure required for proper operation of instruction. |
| Cfg_CalTbl | P_STRAPPING_TABLE_ROW | tag | Tank calibration table, level to volume. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| PlantPAx Control | unknown | unknown | unknown | not stated | — | — |
| Cfg_CalTbl | unknown | unknown | unknown | not stated | — | — |

<a id="table-5"></a>

### P_STRAPPING_TABLE_ROW Structure — members (table-5)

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

- Shared / unspecified: Output tag operands are overwritten.
- Shared / unspecified: Members of a structure operand are overwritten.
- Shared / unspecified: Except when specified, structure operands are shared by multiple instructions.
- Shared / unspecified: There are data conversion rules for mixing numeric data types within an instruction. See Data conversions.
- Shared / unspecified: Public members are standard, visible tag members that are programmatically accessible. Private, hidden members are used in HMI faceplates and are not programmatically accessible. Private members are listed in separate tables after public members.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/plantpax/ptst.html` — SHA-256 `431de65ddb6d0e9ab8d0878666744423f0b9da653adca5acd35513df2fdcfd5d`
  - Instruction Set → plantpax → Process Tank Strapping Table (PTST)
