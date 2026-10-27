# Process High or Low Selector (PHLS)

Logix Designer v38 · instruction

The Process High or Low Selector (PHLS) instruction selects the highest or the lowest of up to six incoming controlled variables (CVs).

This information applies to CompactLogix 5380P, ControlLogix 5580P, and ControlLogix 5590P controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | documented | Function Block Diagram |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1 | table-2, table-3 |
| FBD | unspecified | table-1 | table-2, table-3 |
| ST | instruction | table-1 | table-2, table-3 |

## Source syntax

**ST**

```text
PHLS(PHLSTag);
```

| PHLS argument | Position | Matching source fields |
| --- | --- | --- |
| PHLSTag | 1 | No documented matching type/role |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Configuration Operands — operands (table-1)

Language: shared or unspecified; form: unspecified; instruction: PHLS.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| PHLS | P_HIGH_LOW_SELECT | tag | PHLS structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| PHLS | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### PHLS Input Structure — members (table-2)

Language: shared or unspecified; form: unspecified; instruction: PHLS; structure: PHLS Input.

| Input Members | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. Ladder Diagram: Corresponds to the rung-condition-in. Default is true. |
| Inp_InitializeReq | BOOL | Use this request when reinitializing. Default is false. |
| Inp_1 | REAL | Input #1. Valid = Any float. Default is 0.0. |
| Inp_E1 | REAL | Loop error from primary #1 (optional, used for offset calculation). Valid = Any float. Default is 0.0. |
| Inp_PGain1 | REAL | Proportional gain from primary #1 (optional, used for offset calculation). Valid = Any float. Default is 0.0. |
| Inp_2 | REAL | Input #2. Valid = Any float. Default is 0.0. |
| Inp_E2 | REAL | Loop error from primary #2 (optional, used for offset calculation). Valid = Any float. Default is 0.0. |
| Inp_PGain2 | REAL | Proportional gain from primary #2 (optional, used for offset calculation). Valid = Any float. Default is 0.0. |
| Inp_3 | REAL | Input #3. Valid = Any float. Default is 0.0. |
| Inp_E3 | REAL | Loop error from primary #3 (optional, used for offset calculation). Valid = Any float. Default is 0.0. |
| Inp_PGain3 | REAL | Proportional gain from primary #3 (optional, used for offset calculation). Valid = Any float. Default is 0.0. |
| Inp_4 | REAL | Input #4. Valid = Any float. Default is 0.0. |
| Inp_E4 | REAL | Loop error from primary #4 (optional, used for offset calculation). Valid = Any float. Default is 0.0. |
| Inp_PGain4 | REAL | Proportional gain from primary #4 (optional, used for offset calculation). Valid = Any float. Default is 0.0. |
| Inp_5 | REAL | Input #5. Valid = Any float. Default is 0.0. |
| Inp_E5 | REAL | Loop error from primary #5 (optional, used for offset calculation). Valid = Any float. Default is 0.0. |
| Inp_PGain5 | REAL | Proportional gain from primary #5 (optional, used for offset calculation). Valid = Any float. Default is 0.0. |
| Inp_6 | REAL | Input #6. Valid = Any float. Default is 0.0. |
| Inp_E6 | REAL | Loop error from primary #6 (optional, used for offset calculation). Valid = Any float. Default is 0.0. |
| Inp_PGain6 | REAL | Proportional gain from primary #6 (optional, used for offset calculation). Valid = Any float. Default is 0.0. |
| Inp_InitializeVal | REAL | Initialization value from downstream block. Valid = Any float. Default is 0.0. |
| Cfg_HiLoSel | BOOL | Selection: 1 = High - Select, 0 = Low - Select. Default is false. |
| Cfg_HasInp1 | BOOL | 1 = Inp_1 is connected. Default is true. |
| Cfg_UseInp1 | BOOL | 1 = Inp_1 is included in selection (for maintenance use). Default is true. |
| Cfg_Inp1Offset | BOOL | 1 = Offset Inp_1, Offset = Val +/- Inp_PGain1 * Inp_E1. Default is false. |
| Cfg_HasInp2 | BOOL | 1 = Inp_2 is connected. Default is true. |
| Cfg_UseInp2 | BOOL | 1 = Inp_2 is included in selection (for maintenance use). Default is true. |
| Cfg_Inp2Offset | BOOL | 1 = Offset Inp_2, Offset = Val +/- Inp_PGain2 * Inp_E2. Default is false. |
| Cfg_HasInp3 | BOOL | 1 = Inp_3 is connected. Default is false. |
| Cfg_UseInp3 | BOOL | 1 = Inp_3 is included in selection (for maintenance use). Default is false. |
| Cfg_Inp3Offset | BOOL | 1 = Offset Inp_3, Offset = Val +/- Inp_PGain3 * Inp_E3. Default is false. |
| Cfg_HasInp4 | BOOL | 1 = Inp_4 is connected. Default is false. |
| Cfg_UseInp4 | BOOL | 1 = Inp_4 is included in selection (for maintenance use). Default is false. |
| Cfg_Inp4Offset | BOOL | 1 = Offset Inp_4, Offset = Val +/- Inp_PGain4 * Inp_E4. Default is false. |
| Cfg_HasInp5 | BOOL | 1 = Inp_5 is connected. Default is false. |
| Cfg_UseInp5 | BOOL | 1 = Inp_5 is included in selection (for maintenance use). Default is false. |
| Cfg_Inp5Offset | BOOL | 1 = Offset Inp_5, Offset = Val +/- Inp_PGain5 * Inp_E5. Default is false. |
| Cfg_HasInp6 | BOOL | 1 = Inp_6 is connected. Default is false. |
| Cfg_UseInp6 | BOOL | 1 = Inp_6 is included in selection (for maintenance use). Default is false. |
| Cfg_Inp6Offset | BOOL | 1 = Offset Inp_6, Offset = Val +/- Inp_PGain6 * Inp_E6. Default is false. |
| Cfg_DecPlcs | SINT | Number of decimal places for display. Valid = 0 to 6. Default is 2. |
| Cfg_HasOutNav | BOOL | 1 = Tells HMI to enable navigation to a connected output object. Default is false. |
| Cfg_HasNav | SINT | Set bits to indicate which navigation buttons are enabled: Cfg_HasNav.0 = Inp_1, Cfg_HasNav.1 = Inp_2, Cfg_HasNav.2 = Inp_3, Cfg_HasNav.3 = Inp_4, Cfg_HasNav.4 = Inp_5, Cfg_HasNav.5 = Inp_6. Default is 0. |
| Cfg_OutLoLim | REAL | Output low clamping limit. Valid = any float less than or equal to Cfg_OutHiLim. Default is 0.0 |
| Cfg_OutHiLim | REAL | Output high clamping limit. Valid = any float greater than or equal to Cfg_OutLoLim. Default is 100.0. |
| Cfg_HasMoreObj | BOOL | 1 = Tells HMI an object with more info is available. Default is false. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is true. | — |
| Inp_InitializeReq | input | read | source-label | not stated | Default is false. | — |
| Inp_1 | input | read | source-label | not stated | Default is 0.0. | Valid = Any float. |
| Inp_E1 | input | read | source-label | not stated | Default is 0.0. | Valid = Any float. |
| Inp_PGain1 | input | read | source-label | not stated | Default is 0.0. | Valid = Any float. |
| Inp_2 | input | read | source-label | not stated | Default is 0.0. | Valid = Any float. |
| Inp_E2 | input | read | source-label | not stated | Default is 0.0. | Valid = Any float. |
| Inp_PGain2 | input | read | source-label | not stated | Default is 0.0. | Valid = Any float. |
| Inp_3 | input | read | source-label | not stated | Default is 0.0. | Valid = Any float. |
| Inp_E3 | input | read | source-label | not stated | Default is 0.0. | Valid = Any float. |
| Inp_PGain3 | input | read | source-label | not stated | Default is 0.0. | Valid = Any float. |
| Inp_4 | input | read | source-label | not stated | Default is 0.0. | Valid = Any float. |
| Inp_E4 | input | read | source-label | not stated | Default is 0.0. | Valid = Any float. |
| Inp_PGain4 | input | read | source-label | not stated | Default is 0.0. | Valid = Any float. |
| Inp_5 | input | read | source-label | not stated | Default is 0.0. | Valid = Any float. |
| Inp_E5 | input | read | source-label | not stated | Default is 0.0. | Valid = Any float. |
| Inp_PGain5 | input | read | source-label | not stated | Default is 0.0. | Valid = Any float. |
| Inp_6 | input | read | source-label | not stated | Default is 0.0. | Valid = Any float. |
| Inp_E6 | input | read | source-label | not stated | Default is 0.0. | Valid = Any float. |
| Inp_PGain6 | input | read | source-label | not stated | Default is 0.0. | Valid = Any float. |
| Inp_InitializeVal | input | read | source-label | not stated | Default is 0.0. | Valid = Any float. |
| Cfg_HiLoSel | input | read | source-label | not stated | Default is false. | — |
| Cfg_HasInp1 | input | read | source-label | not stated | Default is true. | — |
| Cfg_UseInp1 | input | read | source-label | not stated | Default is true. | — |
| Cfg_Inp1Offset | input | read | source-label | not stated | Default is false. | — |
| Cfg_HasInp2 | input | read | source-label | not stated | Default is true. | — |
| Cfg_UseInp2 | input | read | source-label | not stated | Default is true. | — |
| Cfg_Inp2Offset | input | read | source-label | not stated | Default is false. | — |
| Cfg_HasInp3 | input | read | source-label | not stated | Default is false. | — |
| Cfg_UseInp3 | input | read | source-label | not stated | Default is false. | — |
| Cfg_Inp3Offset | input | read | source-label | not stated | Default is false. | — |
| Cfg_HasInp4 | input | read | source-label | not stated | Default is false. | — |
| Cfg_UseInp4 | input | read | source-label | not stated | Default is false. | — |
| Cfg_Inp4Offset | input | read | source-label | not stated | Default is false. | — |
| Cfg_HasInp5 | input | read | source-label | not stated | Default is false. | — |
| Cfg_UseInp5 | input | read | source-label | not stated | Default is false. | — |
| Cfg_Inp5Offset | input | read | source-label | not stated | Default is false. | — |
| Cfg_HasInp6 | input | read | source-label | not stated | Default is false. | — |
| Cfg_UseInp6 | input | read | source-label | not stated | Default is false. | — |
| Cfg_Inp6Offset | input | read | source-label | not stated | Default is false. | — |
| Cfg_DecPlcs | input | read | source-label | not stated | Default is 2. | Valid = 0 to 6. |
| Cfg_HasOutNav | input | read | source-label | not stated | Default is false. | — |
| Cfg_HasNav | input | read | source-label | not stated | Default is 0. | — |
| Cfg_OutLoLim | input | read | source-label | not stated | Default is 0.0 | Valid = any float less than or equal to Cfg_OutHiLim. |
| Cfg_OutHiLim | input | read | source-label | not stated | Default is 100.0. | Valid = any float greater than or equal to Cfg_OutLoLim. |
| Cfg_HasMoreObj | input | read | source-label | not stated | Default is false. | — |

<a id="table-3"></a>

### PHLS Input Structure — members (table-3)

Language: shared or unspecified; form: unspecified; instruction: PHLS; structure: PHLS Input.

| Output Members | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | This output state always reflects EnableIn input state. |
| Val | REAL | Output value (selected minimum or maximum) for downstream block. |
| Val_Inp1Prev | REAL | Previous (Feedback) input value for primary #1. |
| Sts_UseInp1Prev | BOOL | Request for primary #1 to use feedback Val_Inp1Prev. |
| Val_Inp2Prev | REAL | Previous (Feedback) input value for primary #2. |
| Sts_UseInp2Prev | BOOL | Request for primary #2 to use feedback Val_Inp2Prev. |
| Val_Inp3Prev | REAL | Previous (Feedback) input value for primary #3. |
| Sts_UseInp3Prev | BOOL | Request for primary #3 to use feedback Val_Inp3Prev. |
| Val_Inp4Prev | REAL | Previous (Feedback) input value for primary #4. |
| Sts_UseInp4Prev | BOOL | Request for primary #4 to use feedback Val_Inp4Prev. |
| Val_Inp5Prev | REAL | Previous (Feedback) input value for primary #5. |
| Sts_UseInp5Prev | BOOL | Request for primary #5 to use feedback Val_Inp5Prev. |
| Val_Inp6Prev | REAL | Previous (Feedback) input value for primary #6. |
| Sts_UseInp6Prev | BOOL | Request for primary #6 to use feedback Val_Inp6Prev. |
| Val_Out | REAL | Output value (selected minimum or maximum Input) for HMI. |
| Val_Sel | DINT | Selected input: 0 = Minimum, 1 = Inp_1, 2 = Inp_2, 3 = Inp_3, 4 = Inp_4, 5 = Inp_5, 6 = Inp_6, 7 = Maximum, 8 = Inp_InitializeVal. |
| Sts_Initialized | BOOL | 1 = Instruction is initialized. |
| Sts_MaintByp | BOOL | 1 = A maintenance bypass is active (display icon on HMI) |
| Sts_Err | BOOL | 1 = Error in configuration, check Sts_ErrHas or Sts_ErrLim for reason. |
| Sts_ErrHas | BOOL | 1 = Configuration error: must HAVE at least one Input. |
| Sts_ErrLim | BOOL | 1 = Configuration error: Cfg_OutHiLim less than or equal to Cfg_OutLoLim. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| Val | output | write | source-label | not stated | — | — |
| Val_Inp1Prev | output | write | source-label | not stated | — | — |
| Sts_UseInp1Prev | output | write | source-label | not stated | — | — |
| Val_Inp2Prev | output | write | source-label | not stated | — | — |
| Sts_UseInp2Prev | output | write | source-label | not stated | — | — |
| Val_Inp3Prev | output | write | source-label | not stated | — | — |
| Sts_UseInp3Prev | output | write | source-label | not stated | — | — |
| Val_Inp4Prev | output | write | source-label | not stated | — | — |
| Sts_UseInp4Prev | output | write | source-label | not stated | — | — |
| Val_Inp5Prev | output | write | source-label | not stated | — | — |
| Sts_UseInp5Prev | output | write | source-label | not stated | — | — |
| Val_Inp6Prev | output | write | source-label | not stated | — | — |
| Sts_UseInp6Prev | output | write | source-label | not stated | — | — |
| Val_Out | output | write | source-label | not stated | — | — |
| Val_Sel | output | write | source-label | not stated | — | — |
| Sts_Initialized | output | write | source-label | not stated | — | — |
| Sts_MaintByp | output | write | source-label | not stated | — | — |
| Sts_Err | output | write | source-label | not stated | — | — |
| Sts_ErrHas | output | write | source-label | not stated | — | — |
| Sts_ErrLim | output | write | source-label | not stated | — | — |

## Interface notes

- Shared / unspecified: Output tag operands are overwritten.
- Shared / unspecified: Members of a structure operand are overwritten.
- Shared / unspecified: Except when specified, structure operands are shared by multiple instructions.
- Shared / unspecified: There are data conversion rules for mixing numeric data types within an instruction. See Data conversions.
- Shared / unspecified: The PHLS instruction does not have any alarms.
- Shared / unspecified: The PHLS instruction does not have any virtualization capability.
- Shared / unspecified: Configure strings for HMI faceplates (FT View) and for the Logix Designer configuration dialog box. The strings are set to extended properties of tag items. Configure the strings in Logix Designer only.
- Shared / unspecified: Description - Description of PHLS Tag
- Shared / unspecified: Label for graphic symbol – Label metadata of PHLS tag
- Shared / unspecified: Display Library for HMI Faceplate call-up - Library metadata of PHLS tag
- Shared / unspecified: Instruction name - Instruction metadata of PHLS tag
- Shared / unspecified: Area name - Area metadata of PHLS tag
- Shared / unspecified: URL link - URL metadata of PHLS tag
- Shared / unspecified: Output Units – Engineering Unit metadata of PHLS member Val_Out tag
- Shared / unspecified: Input Label Input1 – Description metadata of PHLS member Inp_1 tag
- Shared / unspecified: Input Label Input2 – Description metadata of PHLS member Inp_2 tag
- Shared / unspecified: Input Label Input3 – Description metadata of PHLS member Inp_3 tag
- Shared / unspecified: Input Label Input4 – Description metadata of PHLS member Inp_4 tag
- Shared / unspecified: Input Label Input5 – Description metadata of PHLS member Inp_5 tag
- Shared / unspecified: Input Label Input6 – Description metadata of PHLS member Inp_6 tag
- Shared / unspecified: Input1 EU – Engineering Unit metadata of PHLS member Inp_1 tag
- Shared / unspecified: Input2 EU – Engineering Unit metadata of PHLS member Inp_2 tag
- Shared / unspecified: Input3 EU – Engineering Unit metadata of PHLS member Inp_3 tag
- Shared / unspecified: Input4 EU – Engineering Unit metadata of PHLS member Inp_4 tag
- Shared / unspecified: Input5 EU – Engineering Unit metadata of PHLS member Inp_5 tag
- Shared / unspecified: Input6 EU – Engineering Unit metadata of PHLS member Inp_6 tag
- Shared / unspecified: Allow Navigation Object Tag Name Output - Navigation metadata of PHLS member Out_Val tag
- Shared / unspecified: Allow Navigation Object Tag Name Input1 - Navigation metadata of PHLS member Inp_1 tag
- Shared / unspecified: Allow Navigation Object Tag Name Input2 - Navigation metadata of PHLS member Inp_2 tag
- Shared / unspecified: Allow Navigation Object Tag Name Input3 - Navigation metadata of PHLS member Inp_3 tag
- Shared / unspecified: Allow Navigation Object Tag Name Input4 - Navigation metadata of PHLS member Inp_4 tag
- Shared / unspecified: Allow Navigation Object Tag Name Input5 - Navigation metadata of PHLS member Inp_5 tag
- Shared / unspecified: Allow Navigation Object Tag Name Input6 - Navigation metadata of PHLS member Inp_6 tag
- Shared / unspecified: Use the operator faceplate from the PlantPAx library of Process objects for monitoring.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/plantpax/phls.html` — SHA-256 `b2249b15d5394d834440d180eaa918e7d8f636a7e7d72a9258eb7b7fba28c9df`
  - Instruction Set → plantpax → Process High or Low Selector (PHLS)
