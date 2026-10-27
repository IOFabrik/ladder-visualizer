# Jump to Subroutine (JSR), Subroutine (SBR), and Return (RET)

Logix Designer v38 · instruction

The JSR instruction invokes another routine.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, ControlLogix 5580, GuardLogix 5580, and ControlLogix 5590 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | documented | Function Block |
| SFC | documented | Sequential Function Chart |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1, table-2, table-3 |  |
| FBD | unspecified |  |  |
| SFC | element |  |  |
| ST | instruction |  |  |

This source topic documents `JSR`, `SBR`, `RET`. Instruction-specific tables retain their labels.

## Source syntax

**ST**

```text
JSR(RoutineName,InputCount,InputPar,ReturnPar);
```

**ST**

```text
SBR(InputPar);
```

**ST**

```text
RET(ReturnPar);
```

| JSR argument | Position | Matching source fields |
| --- | --- | --- |
| RoutineName | 1 | table-1 row 1 |
| InputCount | 2 | No documented matching type/role |
| InputPar | 3 | table-1 row 2 |
| ReturnPar | 4 | table-1 row 3 |

| SBR argument | Position | Matching source fields |
| --- | --- | --- |
| InputPar | 1 | table-2 row 1 |

| RET argument | Position | Matching source fields |
| --- | --- | --- |
| ReturnPar | 1 | table-3 row 1 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### JSR Instruction — operands (table-1)

Language: RLL; form: instruction; instruction: JSR.

| Operand | Data Type CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, and GuardLogix 5570 controllers | Data Type CompactLogix 5380, ControlLogix 5580, Compact GuardLogix 5380, GuardLogix 5580, and ControlLogix 5590 controllers | Format | Description |
| --- | --- | --- | --- | --- |
| Routine Name | ROUTINE | ROUTINE | name | Subroutine to execute |
| Input Par | BOOL SINT INT DINT REAL structure | BOOL SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL structure DT LDT TIME32 TIME LTIME | immediate tag array tag | Data from this routine to copy to a tag in the subroutine. Input parameters are optional Enter a maximum of 40 input parameters, if needed. |
| Return Par | BOOL SINT INT DINT REAL structure | BOOL SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL structure DT LDT TIME32 TIME LTIME | tag array tag | Tag in this routine to copy result from subroutine. Return parameters are optional Enter a maximum of 40 return parameters, if needed |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Routine Name | unknown | unknown | unknown | not stated | — | — |
| Input Par | input | read | derived | no | — | maximum of 40 input parameters, if needed. |
| Return Par | output | write | derived | no | — | maximum of 40 return parameters, if needed |

<a id="table-2"></a>

### SBR Instruction — operands (table-2)

Language: RLL; form: instruction; instruction: SBR.

| Operand | Data Type CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, and GuardLogix 5570 controllers | Data Type CompactLogix 5380, ControlLogix 5580, Compact GuardLogix 5380, GuardLogix 5580, and ControlLogix 5590 controllers | Format | Description |
| --- | --- | --- | --- | --- |
| Input Par | BOOL SINT INT DINT REAL structure | BOOL SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL structure DT LDT TIME32 TIME LTIME | tag array tag | Tag in this routine into which to copy the corresponding input parameter (maximum 40) from the JSR instruction. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Input Par | output | write | derived | not stated | — | maximum 40) from the JSR instruction. |

<a id="table-3"></a>

### RET Instruction — operands (table-3)

Language: RLL; form: instruction; instruction: RET.

| Operand | Data Type CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, and GuardLogix 5570 controllers | Data Type CompactLogix 5380, ControlLogix 5580, Compact GuardLogix 5380, GuardLogix 5580, and ControlLogix 5590 controllers | Format | Description |
| --- | --- | --- | --- | --- |
| Return Par | BOOL SINT INT DINT REAL structure | BOOL SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL structure DT LDT TIME32 TIME LTIME | immediate tag array tag | Data from this routine to copy to the corresponding return parameter (maximum 40) in the JSR instruction. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Return Par | input | read | derived | not stated | — | maximum 40) in the JSR instruction. |

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/prog-control/jump-to-subroutine--jsr---subroutine--sbr---and-return--ret-.html` — SHA-256 `bfc54a71dc672d27249bc7e8a871250cc20c52c69d412221ccbee50c8d3942db`
  - Instruction Set → prog-control → Jump to Subroutine (JSR), Subroutine (SBR), and Return (RET)
