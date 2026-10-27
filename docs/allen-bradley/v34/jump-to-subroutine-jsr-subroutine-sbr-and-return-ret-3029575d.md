# Jump to Subroutine (JSR), Subroutine (SBR), and Return (RET)

Logix Designer v34 · instruction

The JSR instruction invokes another routine.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | documented | Function Block |
| SFC | documented | Sequential Function Chart |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-2, table-3, table-4 |  |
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
| RoutineName | 1 | table-2 row 1 |
| InputCount | 2 | No documented matching type/role |
| InputPar | 3 | table-2 row 2 |
| ReturnPar | 4 | table-2 row 3 |

| SBR argument | Position | Matching source fields |
| --- | --- | --- |
| InputPar | 1 | table-3 row 1 |

| RET argument | Position | Matching source fields |
| --- | --- | --- |
| ReturnPar | 1 | table-4 row 1 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### JSR Instruction — operands (table-2)

Language: RLL; form: instruction; instruction: JSR.

| Operand | Data Type CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, and GuardLogix 5570 controllers | Data Type CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers | Format | Description |
| --- | --- | --- | --- | --- |
| Routine Name | ROUTINE | ROUTINE | name | Subroutine to execute |
| Input Par | BOOL SINT INT DINT REAL structure | BOOL SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL structure | immediate tag array tag | Data from this routine to copy to a tag in the subroutine. Input parameters are optional Enter a maximum of 40 input parameters, if needed. |
| Return Par | BOOL SINT INT DINT REAL structure | BOOL SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL structure | tag array tag | Tag in this routine to copy result from subroutine. Return parameters are optional Enter a maximum of 40 return parameters, if needed |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Routine Name | unknown | unknown | unknown | not stated | — | — |
| Input Par | input | read | derived | no | — | maximum of 40 input parameters, if needed. |
| Return Par | output | write | derived | no | — | maximum of 40 return parameters, if needed |

<a id="table-3"></a>

### SBR Instruction — operands (table-3)

Language: RLL; form: instruction; instruction: SBR.

| Operand | Data Type CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, and GuardLogix 5570 controllers | Data Type CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers | Format | Description |
| --- | --- | --- | --- | --- |
| Input Par | BOOL SINT INT DINT REAL structure | BOOL SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL structure | tag array tag | Tag in this routine into which to copy the corresponding input parameter (maximum 40) from the JSR instruction. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Input Par | output | write | derived | not stated | — | maximum 40) from the JSR instruction. |

<a id="table-4"></a>

### RET Instruction — operands (table-4)

Language: RLL; form: instruction; instruction: RET.

| Operand | Data Type CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, and GuardLogix 5570 controllers | Data Type CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers | Format | Description |
| --- | --- | --- | --- | --- |
| Return Par | BOOL SINT INT DINT REAL structure | BOOL SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL structure | immediate tag array tag | Data from this routine to copy to the corresponding return parameter (maximum 40) in the JSR instruction. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Return Par | input | read | derived | not stated | — | maximum 40) in the JSR instruction. |

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14696.htm` — SHA-256 `d05adf489b1646e2fe6e9aa91dfc9b1470b59a816cc40b0ba2574ad11979f5b0`
  - Instruction Set → Program Control Instructions → Jump to Subroutine (JSR), Subroutine (SBR), and Return (RET)
- `19359.htm` — SHA-256 `a2af83e4f95fa3fec144fa46094adfe5e4bc5f0646e3c7cc91a44ee2e519511b`
  - Instruction Set → Program Control Instructions → Jump to Subroutine (JSR), Subroutine (SBR), and Return (RET)
- `19375.htm` — SHA-256 `a2af83e4f95fa3fec144fa46094adfe5e4bc5f0646e3c7cc91a44ee2e519511b`
  - Instruction Set → Program Control Instructions → Jump to Subroutine (JSR), Subroutine (SBR), and Return (RET)
- `19377.htm` — SHA-256 `a2af83e4f95fa3fec144fa46094adfe5e4bc5f0646e3c7cc91a44ee2e519511b`
  - Instruction Set → Program Control Instructions → Jump to Subroutine (JSR), Subroutine (SBR), and Return (RET)
- `19378.htm` — SHA-256 `a2af83e4f95fa3fec144fa46094adfe5e4bc5f0646e3c7cc91a44ee2e519511b`
  - Instruction Set → Program Control Instructions → Jump to Subroutine (JSR), Subroutine (SBR), and Return (RET)
- `19379.htm` — SHA-256 `a2af83e4f95fa3fec144fa46094adfe5e4bc5f0646e3c7cc91a44ee2e519511b`
  - Instruction Set → Program Control Instructions → Jump to Subroutine (JSR), Subroutine (SBR), and Return (RET)
- `19497.htm` — SHA-256 `37408be58cd2e54eba210a9182b60d40283d4b64b099af1a83bfaab433d95697`
  - Instruction Set → Program Control Instructions → Jump to Subroutine (JSR), Subroutine (SBR), and Return (RET)
- `19498.htm` — SHA-256 `37408be58cd2e54eba210a9182b60d40283d4b64b099af1a83bfaab433d95697`
  - Instruction Set → Program Control Instructions → Jump to Subroutine (JSR), Subroutine (SBR), and Return (RET)
- `78639.htm` — SHA-256 `a2af83e4f95fa3fec144fa46094adfe5e4bc5f0646e3c7cc91a44ee2e519511b`
  - Instruction Set → Program Control Instructions → Jump to Subroutine (JSR), Subroutine (SBR), and Return (RET)
