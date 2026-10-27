# S-Curve (SCRV)

Logix Designer v38 · instruction

The SCRV instruction performs a ramp function with an added jerk rate.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, CompactLogix 5380, ControlLogix 5580, and ControlLogix 5590 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | unavailable | Ladder Diagram; This instruction is not available in ladder diagram. |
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
SCRV(SCRV_tag);
```

| SCRV argument | Position | Matching source fields |
| --- | --- | --- |
| SCRV_tag | 1 | table-1 row 1; table-2 row 1 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Function Block — operands (table-1)

Language: FBD; form: unspecified; instruction: SCRV.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| SCRV tag | S_CURVE | Structure | SCRV structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| SCRV tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### Structured Text — operands (table-2)

Language: ST; form: instruction; instruction: SCRV.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| SCRV tag | S_CURVE | Structure | SCRV structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| SCRV tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### S_CURVE Structure — members (table-3)

Language: ST; form: instruction; instruction: SCRV; structure: S_CURVE.

| Input Parameter | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If cleared, the instruction does not execute and outputs are not updated. Default is set. |
| In | REAL | The analog signal input to the instruction. Valid = any float Default = 0.0 |
| Initialize | BOOL | The Initialize input to the instruction. When set, the instruction holds Out = InitialValue Default is cleared. |
| InitialValue | REAL | Initial value of S-Curve. When Initialize is set, Out = InitialValue. Valid = any float Default = 0.0 |
| AbsAlgRamp | BOOL | Ramp type. If set, the instruction functions as an absolute value ramp. If cleared, the instruction functions as an algebraic ramp. Default is set |
| AccelRate | REAL | Acceleration rate in input units per second2. A value of zero prevents Out form accelerating. When AccelRate &lt; 0, the instruction assumes AccelRate = 0 and sets the appropriate bit in Status. Valid = 0.0 to maximum positive float Default = 0.0 |
| DecelRate | REAL | Deceleration rate in input units per second2. A value of zero prevents Out form decelerating. When the DecelRate &lt; 0, the instruction assumes DecelRate = 0 and sets the appropriate bit in Status. Valid = 0.0 to maximum positive float Default = 0.0 |
| JerkRate | REAL | Jerk rate in input units per second3. Specifies the maximum rate of change in the acceleration and deceleration rates when ramping output to input. When (JerkRate * DeltaT) S AccelRate or DecelRate, the acceleration and deceleration rates are not bounded. In this situation, the instruction behaves as a ramp function. When JerkRate &lt; 0, the instruction assumes JerkRate = 0 and sets the appropriate bit in Status. Valid = 0.0 to maximum positive float Default = 0.0 |
| HoldMode | BOOL | S-Curve hold mode parameter. This parameter is used with the HoldEnable parameter. If HoldMode is set when HoldEnable is set and Rate = 0, the instruction holds Out constant. In this situation, the instruction holds Out as soon as HoldEnable is set, the JerkRate is ignored, and Out produces a "corner" in its profile. If HoldMode is cleared when HoldEnable is set, the instruction uses the JerkRate to bring Out to a constant value. Out is held when Rate = 0. Do not change HoldMode once HoldEnable is set because the instruction will ignore the change. Default is cleared. |
| HoldEnable | BOOL | S-Curve hold enable parameter. When set, Out is held. When cleared, Out moves from its current value until it equals In. Default is cleared. |
| TimingMode | DINT | Selects timing execution mode. 0 = periodic mode 1 = oversample mode 2 = real time sampling mode For more information about timing modes, see Function Block Attributes. Valid = 0 to 2 Default = 0 |
| OversampleDT | REAL | Execution time for oversample mode. Valid = 0 to 4194.303 seconds Default = 0 |
| RTSTime | DINT | Module update period for real time sampling mode Valid = 1 to 32,767ms Default = 1 |
| RTSTimeStamp | DINT | Module time stamp value for real time sampling mode. Valid = 0 to 32,767ms Default = 0 |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is set. | — |
| In | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| Initialize | input | read | source-label | not stated | Default is cleared. | — |
| InitialValue | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| AbsAlgRamp | input | read | source-label | not stated | Default is set | — |
| AccelRate | input | read | source-label | not stated | Default = 0.0 | Valid = 0.0 to maximum positive float Default = 0.0 |
| DecelRate | input | read | source-label | not stated | Default = 0.0 | Valid = 0.0 to maximum positive float Default = 0.0 |
| JerkRate | input | read | source-label | not stated | Default = 0.0 | Valid = 0.0 to maximum positive float Default = 0.0 |
| HoldMode | input | read | source-label | not stated | Default is cleared. | — |
| HoldEnable | input | read | source-label | not stated | Default is cleared. | — |
| TimingMode | input | read | source-label | not stated | Default = 0 | Valid = 0 to 2 Default = 0 |
| OversampleDT | input | read | source-label | not stated | Default = 0 | Valid = 0 to 4194.303 seconds Default = 0 |
| RTSTime | input | read | source-label | not stated | Default = 1 | Valid = 1 to 32,767ms Default = 1 |
| RTSTimeStamp | input | read | source-label | not stated | Default = 0 | Valid = 0 to 32,767ms Default = 0 |

<a id="table-4"></a>

### S_CURVE Structure — members (table-4)

Language: ST; form: instruction; instruction: SCRV; structure: S_CURVE.

| Output Parameter | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Enable output. |
| S_Mode | BOOL | S_Mode Output. When (Jerk * DeltaT) Rate and Rate &lt; Accel or Decel, S_Mode is set. Otherwise, S_Mode is cleared. |
| Out | REAL | The output of the S-Curve instruction. Math status flags are set for this output. |
| Rate | REAL | Internal change in the Out in units per second. |
| DeltaT | REAL | Elapsed time between updates. This is the elapsed time in seconds used by the control algorithm to calculate the process output. |
| Status | DINT | Status of the function block. |
| InstructFault (Status.0) | BOOL | The instruction detected one of the following execution errors. This is not a minor or major controller error. Check the remaining status bits to determine what occurred. |
| AcceRateInv (Status.1) | BOOL | AccelRate is negative. |
| DecelRateInv (Status.2) | BOOL | DecelRate is negative. |
| JerkRateInv (Status.3) | BOOL | JerkRate is negative. |
| TimingModeInv (Status.27) | BOOL | Invalid timing mode. For more information about timing modes, see Function Block Attributes. |
| RTSMissed (Status.28) | BOOL | Only used in real time sampling mode. Set when ABS \| DeltaT - RTSTime \| &gt; 1 (.001 second). |
| RTSTimeInv (Status.29) | BOOL | Invalid RTSTime value. |
| RTSTimeStampInv (Status.30) | BOOL | Invalid RTSTimeStamp value. |
| DeltaT (Status.31) | BOOL | Invalid DeltaT value. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| S_Mode | output | write | source-label | not stated | — | — |
| Out | output | write | source-label | not stated | — | — |
| Rate | output | write | source-label | not stated | — | — |
| DeltaT | output | write | source-label | not stated | — | — |
| Status | output | write | source-label | not stated | — | — |
| InstructFault (Status.0) | output | write | source-label | not stated | — | — |
| AcceRateInv (Status.1) | output | write | source-label | not stated | — | — |
| DecelRateInv (Status.2) | output | write | source-label | not stated | — | — |
| JerkRateInv (Status.3) | output | write | source-label | not stated | — | — |
| TimingModeInv (Status.27) | output | write | source-label | not stated | — | — |
| RTSMissed (Status.28) | output | write | source-label | not stated | — | — |
| RTSTimeInv (Status.29) | output | write | source-label | not stated | — | — |
| RTSTimeStampInv (Status.30) | output | write | source-label | not stated | — | — |
| DeltaT (Status.31) | output | write | source-label | not stated | — | — |

## Interface notes

- ST / instruction: See Structured Text Syntax for more information of the syntax of expressions within structured text.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/proc-drives-drives/s-curve--scrv-_2.html` — SHA-256 `47ebfd54f6c4e9369ac407a3fac4d657ec55a33463d3f6870eb84e3832717399`
  - Instruction Set → proc-drives-drives → S-Curve (SCRV)
- `help/clinset/proc-drives-drives/s-curve--scrv-.html` — SHA-256 `e1049f8dd13058863be2167e12147a304a5008ad52aa09554fffb6f044677131`
  - Instruction Set → proc-drives-drives → S-Curve (SCRV)
