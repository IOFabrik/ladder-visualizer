# Position Proportional (POSP)

Logix Designer v34 · instruction

The POSP instruction opens or closes a device by pulsing open or close contacts at a user defined cycle time with a pulse width proportional to the difference between the desired and actual positions.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers.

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
POSP(POSP_tag)
```

| POSP argument | Position | Matching source fields |
| --- | --- | --- |
| POSP_tag | 1 | table-1 row 1 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Function Block — operands (table-1)

Language: FBD; form: unspecified; instruction: POSP.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| POSP tag | POSITION_PROP | Structure | POSP structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| POSP tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### Structured Text — operands (table-2)

Language: ST; form: instruction; instruction: POSP.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| block tag | POSITION_PROP | Structure | POSP structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| block tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### POSITION_PROP Structure — members (table-3)

Language: ST; form: instruction; instruction: POSP; structure: POSITION_PROP.

| Input Parameter | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If false, the instruction does not execute and outputs are not updated. Default is true. |
| SP | REAL | Setpoint. This is the desired value for the position. This value must use the same engineering units as Position. Valid = any float Default = 0.0 |
| Position | REAL | Position feedback. This analog input comes from the position feedback from the device. Valid = any float Default = 0.0 |
| OpenedFB | BOOL | Opened feedback. This input signals when the device is fully opened. When true, the open output is not allowed to turn on. Default is false. |
| ClosedFB | BOOL | Closed feedback. This input signals when the device is fully closed. When true, the close output is not allowed to turn on. Default is false. |
| PositionEUMax | REAL | Maximum scaled value of Position and SP. Valid = any float Default = 100.0 |
| PositionEUMin | REAL | Minimum scaled value of Position and SP. Valid = any float Default = 0.0 |
| CycleTime | REAL | Period of the output pulse in seconds. A value of zero clears both OpenOut and CloseOut. If this value is invalid, the instruction assumes a value of zero and sets the appropriate bit in Status. Valid = any positive float Default = 0.0 |
| OpenRate | REAL | Open rate of the device in %/second. A value of zero clears OpenOut. If this value is invalid, the instruction assumes a value of zero and sets the appropriate bit in Status. Valid = any positive float Default = 0.0 |
| CloseRate | REAL | Close rate of the device in %/second. A value of zero clears CloseOut. If this value is invalid, the instruction assumes a value of zero and sets the appropriate bit in Status. Valid = any positive float Default = 0.0 |
| MaxOnTime | REAL | Maximum time in seconds that an open or close pulse can be on. If OpenTime or CloseTime is calculated to be larger than this value, they are limited to this value. If this value is invalid, the instruction assumes a value of CycleTime and sets the appropriate bit in Status. Valid = 0.0 to CycleTime Default = CycleTime |
| MinOnTime | REAL | Minimum time in seconds that an open or close pulse can be on. If OpenTime or CloseTime is calculated to be less than this value, they are set to zero. If this value is invalid, the instruction assumes a value of zero and sets the appropriate bit in Status. Valid = 0.0 to MaxOnTime Default = 0.0 |
| Deadtime | REAL | Additional pulse time in seconds to overcome friction in the device. Deadtime is added to the OpenTime or CloseTime when the device changes direction or is stopped. If this value is invalid, the instruction sets the appropriate bit in Status and uses a value of Deadtime = 0.0. Valid = 0.0 to MaxOnTime Default = 0.0 |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is true. | — |
| SP | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| Position | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| OpenedFB | input | read | source-label | not stated | Default is false. | — |
| ClosedFB | input | read | source-label | not stated | Default is false. | — |
| PositionEUMax | input | read | source-label | not stated | Default = 100.0 | Valid = any float Default = 100.0 |
| PositionEUMin | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| CycleTime | input | read | source-label | not stated | Default = 0.0 | Valid = any positive float Default = 0.0 |
| OpenRate | input | read | source-label | not stated | Default = 0.0 | Valid = any positive float Default = 0.0 |
| CloseRate | input | read | source-label | not stated | Default = 0.0 | Valid = any positive float Default = 0.0 |
| MaxOnTime | input | read | source-label | not stated | Default = CycleTime | Valid = 0.0 to CycleTime Default = CycleTime |
| MinOnTime | input | read | source-label | not stated | Default = 0.0 | Valid = 0.0 to MaxOnTime Default = 0.0 |
| Deadtime | input | read | source-label | not stated | Default = 0.0 | Valid = 0.0 to MaxOnTime Default = 0.0 |

<a id="table-4"></a>

### POSITION_PROP Structure — members (table-4)

Language: ST; form: instruction; instruction: POSP; structure: POSITION_PROP.

| Output Parameter | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if instruction is enabled. Cleared to false if PositionPercent overflows. |
| OpenOut | BOOL | This output is pulsed to open the device. |
| CloseOut | BOOL | This output is pulsed to close the device. |
| PositionPercent | REAL | Position feedback is expressed as percent of the Position span. |
| SPPercent | REAL | Setpoint is expressed as percent of the Position span. |
| OpenTime | REAL | Pulse time in seconds of OpenOutput for the current cycle. |
| CloseTime | REAL | Pulse time in seconds of CloseOutput for the current cycle. |
| Status | DINT | Status of the function block. |
| InstructFault (Status.0) | BOOL | The instruction detected one of the following execution errors. This is not a minor or major controller error. Check the remaining status bits to determine what occurred. |
| CycleTimeInv (Status.1) | BOOL | Invalid CycleTime value. The instruction uses zero. |
| OpenRateInv (Status.2) | BOOL | Invalid OpenRate value. The instruction uses zero. |
| CloseRateInv (Status.3) | BOOL | Invalid CloseRate value. The instruction uses zero. |
| MaxOnTimeInv (Status.4) | BOOL | Invalid MaxOnTime value. The instruction uses the CycleTime value. |
| MinOnTimeInv (Status.5) | BOOL | Invalid MinOnTime value. The instruction uses zero. |
| DeadtimeInv (Status.6) | BOOL | Invalid Deadtime value. The instruction uses zero. |
| PositionPctInv (Status.7) | BOOL | The calculated PositionPercent value is out of range. |
| SPPercentInv (Status.8) | BOOL | The calculated SPPercent value is out of range. |
| PositionSpanInv (Status.9) | BOOL | PositionEUMax = PositionEUMin. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| OpenOut | output | write | source-label | not stated | — | — |
| CloseOut | output | write | source-label | not stated | — | — |
| PositionPercent | output | write | source-label | not stated | — | — |
| SPPercent | output | write | source-label | not stated | — | — |
| OpenTime | output | write | source-label | not stated | — | — |
| CloseTime | output | write | source-label | not stated | — | — |
| Status | output | write | source-label | not stated | — | — |
| InstructFault (Status.0) | output | write | source-label | not stated | — | — |
| CycleTimeInv (Status.1) | output | write | source-label | not stated | — | — |
| OpenRateInv (Status.2) | output | write | source-label | not stated | — | — |
| CloseRateInv (Status.3) | output | write | source-label | not stated | — | — |
| MaxOnTimeInv (Status.4) | output | write | source-label | not stated | — | — |
| MinOnTimeInv (Status.5) | output | write | source-label | not stated | — | — |
| DeadtimeInv (Status.6) | output | write | source-label | not stated | — | — |
| PositionPctInv (Status.7) | output | write | source-label | not stated | — | — |
| SPPercentInv (Status.8) | output | write | source-label | not stated | — | — |
| PositionSpanInv (Status.9) | output | write | source-label | not stated | — | — |

## Interface notes

- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14814.htm` — SHA-256 `07cb9b65731fb5d1527a16013116bac67994d69b1a1033dc48d5372d196eaa87`
  - Instruction Set → Process Control Instructions → Position Proportional (POSP)
- `19840.htm` — SHA-256 `4021b326fff7a44799e1a55c544fb406d8e0af53330e8bdb055038795419134e`
  - Instruction Set → Process Control Instructions → Position Proportional (POSP)
