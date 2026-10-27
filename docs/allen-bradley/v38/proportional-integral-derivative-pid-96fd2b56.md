# Proportional Integral Derivative (PID)

Logix Designer v38 · instruction

The PID instruction controls a process variable such as flow, pressure, temperature, or level.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, ControlLogix 5580, GuardLogix 5580, and ControlLogix 5590 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1 | table-2 |
| ST | instruction |  |  |

## Source syntax

**ST**

```text
PID(PID,ProcessVariable,Tieback,ControlVariable,PIDMasterLoop,InHoldBit,InHoldValue);
```

| PID argument | Position | Matching source fields |
| --- | --- | --- |
| PID | 1 | table-1 row 1 |
| ProcessVariable | 2 | table-1 row 2; table-1 row 28 |
| Tieback | 3 | table-1 row 6 |
| ControlVariable | 4 | table-1 row 10 |
| PIDMasterLoop | 5 | table-1 row 15 |
| InHoldBit | 6 | table-1 row 19 |
| InHoldValue | 7 | table-1 row 22 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram — operands (table-1)

Language: RLL; form: instruction; instruction: PID.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| PID | PID | structure | PID structure |
| Process variable | SINT | tag | Value you want to control |
| Process variable | INT | tag | Value you want to control |
| Process variable | DINT | tag | Value you want to control |
| Process variable | REAL | tag | Value you want to control |
| Tieback | SINT | immediate | (optional) |
| Tieback | INT | tag |  |
| Tieback | DINT |  | Output of a hardware hand/auto station which is bypassing the output of the controller. Enter 0 if you don’t want to use this parameter |
| Tieback | REAL |  |  |
| Control variable | SINT | tag | Value which goes to the final control device (valve, damper, etc.) |
| Control variable | INT | tag |  |
| Control variable | DINT | tag | If you are using the deadband, the Control variable must be REAL or it will be forced to 0 when the error is within the deadband. |
| Control variable | DINT | tag |  |
| Control variable | REAL | tag |  |
| PID master loop | PID | Structure | Optional |
| PID master loop | PID | Structure | PID tag for the master PID |
| PID master loop | PID | Structure | If you are performing cascade control and this PID is a slave loop, enter the name of the master PID |
| PID master loop | PID | Structure | Enter 0 if you do not want to use this parameter |
| Inhold bit | BOOL | tag | Optional |
| Inhold bit |  |  | Current status of the inhold bit from a 1756 analog |
| Inhold bit |  |  | Output channel to support bumpless restart |
| Inhold value | SINT | tag | Optional |
| Inhold value | INT | tag | Data readback value from a 1756 analog output |
| Inhold value | DINT | tag | Channel to support bumpless restart |
| Inhold value | REAL | tag | Enter 0 if you don’t want to use this parameter |
| Setpoint |  |  | Display only |
| Setpoint |  |  | Current value of the setpoint |
| Process variable |  |  | Display only |
| Process variable |  |  | Current value of the scaled Process_Variable |
| Output % |  |  | Display only |
| Output % |  |  | Current output percentage value |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| PID | unknown | unknown | unknown | not stated | — | — |
| Process variable | unknown | unknown | unknown | not stated | — | — |
| Tieback | unknown | unknown | unknown | no | — | — |
| Control variable | unknown | unknown | unknown | not stated | — | — |
| PID master loop | unknown | unknown | unknown | no | — | — |
| Inhold bit | unknown | unknown | unknown | no | — | — |
| Inhold value | unknown | unknown | unknown | no | — | — |
| Setpoint | unknown | unknown | unknown | not stated | — | — |
| Process variable | unknown | unknown | unknown | not stated | — | — |
| Output % | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### PID structure — members (table-2)

Language: RLL; form: instruction; instruction: PID; structure: PID.

| Mnemonic | Data Type | Description |
| --- | --- | --- |
| .CTL | DINT | The .CTL member provides access to the status members (bits) in one, 32-bit word. Bits 07-15 are set by the PID instruction. See .CTL member. |
| .SP | REAL | setpoint |
| .KP | REAL | Independent - proportional gain (unitless) |
| .KP | REAL | Dependent - controller gain (unitless) |
| .KI | REAL | Independent - integral gain (1/sec) |
| .KI | REAL | Dependent - reset time (minutes per repeat) |
| .KD | REAL | Independent - derivative gain (seconds) |
| .KD | REAL | Dependent - rate time (minutes) |
| .BIAS | REAL | feedforward or bias % |
| .MAXS | REAL | maximum engineering unit scaling value |
| .MINS | REAL | minimum engineering unit scaling value |
| .DB | REAL | deadband engineering units |
| .SO | REAL | set output % |
| .MAXO | REAL | maximum output limit (% of output) |
| .MINO | REAL | minimum output limit (% of output) |
| .UPD | REAL | loop update time (seconds) |
| .PV | REAL | scaled PV value |
| .ERR | REAL | scaled error value |
| .OUT | REAL | output % |
| .PVH | REAL | process variable high alarm limit |
| .PVL | REAL | process variable low alarm limit |
| .DVP | REAL | positive deviation alarm limit |
| .DVN | REAL | negative deviation alarm limit |
| .PVDB | REAL | process variable alarm deadband |
| .DVDB | REAL | deviation alarm deadband |
| .MAXI | REAL | maximum PV value (unscaled input) |
| .MINI | REAL | minimum PV value (unscaled input) |
| .TIE | REAL | tieback value for manual control |
| .MAXCV | REAL | maximum CV value (corresponding to 100%) |
| .MINCV | REAL | minimum CV value (corresponding to 0%) |
| .MINITIE | REAL | minimum tieback value (corresponding to 100%) |
| .MAXTIE | REAL | maximum tieback value (corresponding to 0%) |
| .DATA[17] | REAL | The .DATA member stores: .DATA[0] - integral accumulation .DATA[1] - derivative smoothing temporary value .DATA[2] - previous .PV value .DATA[3] - previous .ERR value .DATA[4] - previous valid .SP value .DATA[5] - percent scaling constant .DATA[6] - .PV scaling constant .DATA[7] - derivative scaling constant .DATA[8] - previous .KP value .DATA[9] - previous .KI value .DATA[10] - previous .KD value .DATA[11] - dependend gain .KP .DATA[12] - dependend gain .KI .DATA[13] - dependend gain .KD .DATA[14] - previous .CV value .DATA[15] - .CV descaling constant .DATA[16] - tieback descaling constant |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| .CTL | unknown | unknown | unknown | not stated | — | — |
| .SP | unknown | unknown | unknown | not stated | — | — |
| .KP | unknown | unknown | unknown | not stated | — | — |
| .KI | unknown | unknown | unknown | not stated | — | — |
| .KD | unknown | unknown | unknown | not stated | — | — |
| .BIAS | unknown | unknown | unknown | not stated | — | — |
| .MAXS | unknown | unknown | unknown | not stated | — | — |
| .MINS | unknown | unknown | unknown | not stated | — | — |
| .DB | unknown | unknown | unknown | not stated | — | — |
| .SO | unknown | unknown | unknown | not stated | — | — |
| .MAXO | unknown | unknown | unknown | not stated | — | — |
| .MINO | unknown | unknown | unknown | not stated | — | — |
| .UPD | unknown | unknown | unknown | not stated | — | — |
| .PV | unknown | unknown | unknown | not stated | — | — |
| .ERR | unknown | unknown | unknown | not stated | — | — |
| .OUT | unknown | unknown | unknown | not stated | — | — |
| .PVH | unknown | unknown | unknown | not stated | — | — |
| .PVL | unknown | unknown | unknown | not stated | — | — |
| .DVP | unknown | unknown | unknown | not stated | — | — |
| .DVN | unknown | unknown | unknown | not stated | — | — |
| .PVDB | unknown | unknown | unknown | not stated | — | — |
| .DVDB | unknown | unknown | unknown | not stated | — | — |
| .MAXI | unknown | unknown | unknown | not stated | — | — |
| .MINI | unknown | unknown | unknown | not stated | — | — |
| .TIE | unknown | unknown | unknown | not stated | — | — |
| .MAXCV | unknown | unknown | unknown | not stated | — | — |
| .MINCV | unknown | unknown | unknown | not stated | — | — |
| .MINITIE | unknown | unknown | unknown | not stated | — | — |
| .MAXTIE | unknown | unknown | unknown | not stated | — | — |
| .DATA[17] | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixed data types within an instruction. See Data conversions.
- RLL / instruction: Specify a unique PID structure for each PID instruction.

## Source uncertainties and extraction notices

- **missing-source-type** (table-1, Setpoint): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-1, Process variable): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-1, Output %): The source has no separate data-type value for this field; consult its description and format.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/special/Proportional-integral-derivative--pid-.html` — SHA-256 `839be874a9766ad243691984bff302388c56cce7651ece4147d8c5feb295ba45`
  - Instruction Set → special → Proportional Integral Derivative (PID)
