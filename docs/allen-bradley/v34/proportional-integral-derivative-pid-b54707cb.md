# Proportional Integral Derivative (PID)

Logix Designer v34 · instruction

The PID instruction controls a process variable such as flow, pressure, temperature, or level.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1 | table-3 |
| FBD | unspecified |  |  |
| ST | instruction | table-2 | table-3 |

## Source syntax

**ST**

```text
PID(PID,ProcessVariable,Tieback,ControlVariable,PIDMasterLoop,InHoldBit,InHoldValue);
```

| PID argument | Position | Matching source fields |
| --- | --- | --- |
| PID | 1 | table-1 row 1; table-2 row 1 |
| ProcessVariable | 2 | table-1 row 2; table-1 row 28; table-2 row 2; table-2 row 28 |
| Tieback | 3 | table-1 row 6; table-2 row 6 |
| ControlVariable | 4 | table-1 row 10; table-2 row 10 |
| PIDMasterLoop | 5 | table-1 row 15; table-2 row 15 |
| InHoldBit | 6 | table-1 row 19; table-2 row 19 |
| InHoldValue | 7 | table-1 row 22; table-2 row 22 |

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

### Structured Text — operands (table-2)

Language: ST; form: instruction; instruction: PID.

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
| PID master loop | PID | Structure | If you are performing cascade control and this PID is a slave loop, enter the name of the master PID. |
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

<a id="table-3"></a>

### PID structure — members (table-3)

Language: ST; form: instruction; instruction: PID; structure: PID.

| Mnemonic | Data Type | Description | Description | Description |
| --- | --- | --- | --- | --- |
| .CTL | DINT | The .CTL member provides access to the status members (bits) in one, 32-bit word. Bits 07-15 are set by the PID instruction | The .CTL member provides access to the status members (bits) in one, 32-bit word. Bits 07-15 are set by the PID instruction | The .CTL member provides access to the status members (bits) in one, 32-bit word. Bits 07-15 are set by the PID instruction |
| .CTL | DINT | Bit | Number | Description |
| .CTL | DINT | .EN | 31 |  |
| .CTL | DINT | .CT | 30 | cascade type (0=slave; 1=master) |
| .CTL | DINT | .CL | 29 | cascade loop (0=no; 1=yes) |
| .CTL | DINT | .PVT | 28 | process variable tracking (0=no; 1=yes) |
| .CTL | DINT | .DOE | 27 | derivative of (0=PV; 1=error) |
| .CTL | DINT | .SWM | 26 | software mode (0=no-auto); 1=yes- sw manual) |
| .CTL | DINT | .CA | 25 | control action (0=reverse (SP-PV); 1=direct (PV- SP)) |
| .CTL | DINT | .MO | 24 | station mode (0=automatic; 1=manual) |
| .CTL | DINT | .PE | 23 | PID equation (0=independent; 1=dependent) |
| .CTL | DINT | .NDF | 22 | derivative smoothing (0=no; 1=yes) |
| .CTL | DINT | .NOBC | 21 | bias calculation (0=no; 1=yes) |
| .CTL | DINT | .NOZC | 20 | zero crossing (0=no; 1=for deadband) |
| .CTL | DINT | .INI | 15 | PID initialized (0=no; 1=yes) |
| .CTL | DINT | .SPOR | 14 | setpoint out of range (0=no; 1=yes) |
| .CTL | DINT | .OLL | 13 | CV is below minimum output value (0=no; 1=yes) |
| .CTL | DINT | .OLH | 12 | CV is above maximum output value (0=no; 1=yes) |
| .CTL | DINT | .EWD | 11 | error is within deadband (0=no; 1=yes) |
| .CTL | DINT | .DVNA | 10 | error is alarmed low (0=no; 1=yes) |
| .CTL | DINT | .DVPA | 9 | error is alarmed high (0=no; 1=yes) |
| .CTL | DINT | .PVLA | 8 | PV is alarmed low (0=no; 1=yes) |
| .CTL | DINT | .PVHA | 7 | PV is alarmed high (0=no; 1=yes) |
| .SP | REAL | setpoint | setpoint | setpoint |
| .KP | REAL | Independent - proportional gain (unitless) | Independent - proportional gain (unitless) | Independent - proportional gain (unitless) |
| .KP | REAL | Dependent - controller gain (unitless) | Dependent - controller gain (unitless) | Dependent - controller gain (unitless) |
| .KI | REAL | Independent - integral gain (1/sec) | Independent - integral gain (1/sec) | Independent - integral gain (1/sec) |
| .KI | REAL | Dependent - reset time (minutes per repeat) | Dependent - reset time (minutes per repeat) | Dependent - reset time (minutes per repeat) |
| .KD | REAL | Independent - derivative gain (seconds) | Independent - derivative gain (seconds) | Independent - derivative gain (seconds) |
| .KD | REAL | Dependent - rate time (minutes) | Dependent - rate time (minutes) | Dependent - rate time (minutes) |
| .BIAS | REAL | feedforward or bias % | feedforward or bias % | feedforward or bias % |
| .MAXS | REAL | maximum engineering unit scaling value | maximum engineering unit scaling value | maximum engineering unit scaling value |
| .MINS | REAL | minimum engineering unit scaling value | minimum engineering unit scaling value | minimum engineering unit scaling value |
| .DB | REAL | deadband engineering units | deadband engineering units | deadband engineering units |
| .SO | REAL | set output % | set output % | set output % |
| .MAXO | REAL | maximum output limit (% of output) | maximum output limit (% of output) | maximum output limit (% of output) |
| .MINO | REAL | minimum output limit (% of output) | minimum output limit (% of output) | minimum output limit (% of output) |
| .UPD | REAL | loop update time (seconds) | loop update time (seconds) | loop update time (seconds) |
| .PV | REAL | scaled PV value | scaled PV value | scaled PV value |
| .ERR | REAL | scaled error value | scaled error value | scaled error value |
| .OUT | REAL | output % | output % | output % |
| .PVH | REAL | process variable high alarm limit | process variable high alarm limit | process variable high alarm limit |
| .PVL | REAL | process variable low alarm limit | process variable low alarm limit | process variable low alarm limit |
| .DVP | REAL | positive deviation alarm limit | positive deviation alarm limit | positive deviation alarm limit |
| .DVN | REAL | negative deviation alarm limit | negative deviation alarm limit | negative deviation alarm limit |
| .PVDB | REAL | process variable alarm deadband | process variable alarm deadband | process variable alarm deadband |
| .DVDB | REAL | deviation alarm deadband | deviation alarm deadband | deviation alarm deadband |
| .MAXI | REAL | maximum PV value (unscaled input) | maximum PV value (unscaled input) | maximum PV value (unscaled input) |
| .MINI | REAL | minimum PV value (unscaled input) | minimum PV value (unscaled input) | minimum PV value (unscaled input) |
| .TIE | REAL | tieback value for manual control | tieback value for manual control | tieback value for manual control |
| .MAXCV | REAL | maximum CV value (corresponding to 100%) | maximum CV value (corresponding to 100%) | maximum CV value (corresponding to 100%) |
| .MINCV | REAL | minimum CV value (corresponding to 0%) | minimum CV value (corresponding to 0%) | minimum CV value (corresponding to 0%) |
| .MINTIE | REAL | minimum tieback value (corresponding to 100%) | minimum tieback value (corresponding to 100%) | minimum tieback value (corresponding to 100%) |
| .MAXTIE | REAL | maximum tieback value (corresponding to 0%) | maximum tieback value (corresponding to 0%) | maximum tieback value (corresponding to 0%) |
| .DATA[17] | REAL | The .DATA member stores: | The .DATA member stores: | The .DATA member stores: |
| .DATA[17] | REAL | Element | Description | Description |
| .DATA[17] | REAL | .DATA[0] | integral accumulation | integral accumulation |
| .DATA[17] | REAL | .DATA[1] | derivative smoothing temporary value | derivative smoothing temporary value |
| .DATA[17] | REAL | .DATA[2] | previous .PV value | previous .PV value |
| .DATA[17] | REAL | .DATA[3] | previous .ERR value | previous .ERR value |
| .DATA[17] | REAL | .DATA[4] | previous valid .SP value | previous valid .SP value |
| .DATA[17] | REAL | .DATA[5] | percent scaling constant | percent scaling constant |
| .DATA[17] | REAL | .DATA[6] | .PV scaling constant | .PV scaling constant |
| .DATA[17] | REAL | .DATA[7] | derivative scaling constant | derivative scaling constant |
| .DATA[17] | REAL | .DATA[8] | previous .KP value | previous .KP value |
| .DATA[17] | REAL | .DATA[9] | previous .KI value | previous .KI value |
| .DATA[17] | REAL | .DATA[10] | previous .KD value | previous .KD value |
| .DATA[17] | REAL | .DATA[11] | dependend gain .KP | dependend gain .KP |
| .DATA[17] | REAL | .DATA[12] | dependend gain .KI | dependend gain .KI |
| .DATA[17] | REAL | .DATA[13] | dependend gain .KD | dependend gain .KD |
| .DATA[17] | REAL | .DATA[14] | previous .CV value | previous .CV value |
| .DATA[17] | REAL | .DATA[15] | .CV descaling constant | .CV descaling constant |
| .DATA[17] | REAL | .DATA[16] | tieback descaling constant | tieback descaling constant |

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
| .MINTIE | unknown | unknown | unknown | not stated | — | — |
| .MAXTIE | unknown | unknown | unknown | not stated | — | — |
| .DATA[17] | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixed data types within an instruction. See Data Conversion.
- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.
- ST / instruction: Specify a unique PID structure for each PID instruction.

## Source uncertainties and extraction notices

- **missing-source-type** (table-1, Setpoint): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-1, Process variable): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-1, Output %): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-2, Setpoint): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-2, Process variable): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-2, Output %): The source has no separate data-type value for this field; consult its description and format.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14709.htm` — SHA-256 `4845745a48d083779a50d844285c2ed7b78523ce3c38b79436004d1d40abad0b`
  - Instruction Set → Special Instructions → Proportional Integral Derivative (PID)
- `78634.htm` — SHA-256 `0e5ee1459c7a0fdb070ae86f2c2db7540527bdc74c38c88deeda53b6cfe2af38`
  - Instruction Set → Special Instructions → Proportional Integral Derivative (PID)
