# Scale (SCL)

Logix Designer v38 · instruction

The Scale (SCL) instruction converts an unscaled input value to a floating point value in engineering units.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, ControlLogix 5580, GuardLogix 5580, and ControlLogix 5590 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | unavailable | Ladder Diagram; This instruction is not available in ladder diagram logic. |
| FBD | documented | Function Block |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction |  |  |
| FBD | unspecified | table-1 | table-3, table-4 |
| ST | instruction | table-2 | table-3, table-4 |

## Source syntax

**ST**

```text
SCL(SCL_tag)
```

| SCL argument | Position | Matching source fields |
| --- | --- | --- |
| SCL_tag | 1 | table-1 row 1; table-2 row 1 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Function Block — operands (table-1)

Language: FBD; form: unspecified; instruction: SCL.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| SCL tag | SCALE | Structure | SCL structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| SCL tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### Structured Text — operands (table-2)

Language: ST; form: instruction; instruction: SCL.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| SCL tag | SCALE | Structure | SCL structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| SCL tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### SCALE Structure — members (table-3)

Language: ST; form: instruction; instruction: SCL; structure: SCALE.

| Input Parameter | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If false, the instruction does not execute and outputs are not updated. Default is true. |
| In | REAL | The analog signal input. Valid = any float Default = 0.0 |
| InRawMax | REAL | The maximum value attainable by the input to the instruction. If InRawMax InRawMin, the instruction sets the appropriate bit in Status and stops updating the output. Valid = InRawMax &gt; InRawMin Default = 0.0 |
| InRawMin | REAL | The minimum value attainable by the input to the instruction. If InRawMin InRawMax, the instruction sets the appropriate bit in Status and stops updating the output. Valid = InRawMin &lt; InRawMax Default = 0.0 |
| InEUMax | REAL | The scaled value of the input corresponding to InRawMax. Valid = any real value Default = 0.0 |
| InEUMin | REAL | The scaled value of the input corresponding to InRawMin. Valid = any real value Default = 0.0 |
| Limiting | BOOL | Limiting selector. If true, Out is limited to between InEUMin and InEUMax. Default is false. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is true. | — |
| In | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| InRawMax | input | read | source-label | not stated | Default = 0.0 | Valid = InRawMax &gt; InRawMin Default = 0.0 |
| InRawMin | input | read | source-label | not stated | Default = 0.0 | Valid = InRawMin &lt; InRawMax Default = 0.0 |
| InEUMax | input | read | source-label | not stated | Default = 0.0 | Valid = any real value Default = 0.0 |
| InEUMin | input | read | source-label | not stated | Default = 0.0 | Valid = any real value Default = 0.0 |
| Limiting | input | read | source-label | not stated | Default is false. | — |

<a id="table-4"></a>

### SCALE Structure — members (table-4)

Language: ST; form: instruction; instruction: SCL; structure: SCALE.

| Output Parameter | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if instruction is enabled. Cleared to false if Out overflows. |
| Out | REAL | The output that represents scaled value of the analog input. Valid = any real value Default = InEUMin |
| MaxAlarm | BOOL | The above maximum input alarm indicator. This value is set to true when In&gt; InRawMax. |
| MinAlarm | BOOL | The below minimum input alarm indicator. This value is set to true when In &lt; InRawMin. |
| Status | DINT | Status of the function block. |
| InstructFault (Status.0) | BOOL | The instruction detected one of the following execution errors. This is not a minor or major controller error. Check the remaining status bits to determine what occurred. |
| InRawRangeInv (Status.1) | BOOL | InRawMin InRawMax. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| Out | output | write | source-label | not stated | Default = InEUMin | Valid = any real value Default = InEUMin |
| MaxAlarm | output | write | source-label | not stated | — | — |
| MinAlarm | output | write | source-label | not stated | — | — |
| Status | output | write | source-label | not stated | — | — |
| InstructFault (Status.0) | output | write | source-label | not stated | — | — |
| InRawRangeInv (Status.1) | output | write | source-label | not stated | — | — |

## Interface notes

- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/proc-drives-proc-control/scl.html` — SHA-256 `901b30a79f2340d3e0f595417ccb5417afa4074ef5e8a84bf482383cef7827a2`
  - Instruction Set → proc-drives-proc-control → Scale (SCL)
