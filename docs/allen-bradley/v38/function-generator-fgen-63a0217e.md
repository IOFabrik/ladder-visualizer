# Function Generator (FGEN)

Logix Designer v38 · instruction

The Function Generator (FGEN) instruction converts an input based on a piece-wise linear function.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, ControlLogix 5580, GuardLogix 5580, and ControlLogix 5590 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | documented | Function Block |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1 |  |
| FBD | unspecified | table-2 |  |
| ST | instruction | table-3 | table-4, table-5 |

## Source syntax

**ST**

```text
FGEN(FGEN_tag,X1,Y1,X2,Y2);
```

| FGEN argument | Position | Matching source fields |
| --- | --- | --- |
| FGEN_tag | 1 | table-1 row 1; table-2 row 1; table-3 row 1 |
| X1 | 2 | table-1 row 3; table-2 row 2; table-3 row 2 |
| Y1 | 3 | table-1 row 4; table-2 row 3; table-3 row 3 |
| X2 | 4 | table-1 row 5; table-2 row 4; table-3 row 4 |
| Y2 | 5 | table-1 row 6; table-2 row 5; table-3 row 5 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram — operands (table-1)

Language: RLL; form: instruction; instruction: FGEN.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| FGEN tag | FUNCTION_ GENERATOR | structure | FGEN structure |
| In | REAL | tag / immediate | The analog signal input to the instruction. Valid = any float |
| X1 | REAL | array | X-axis array, table one. Combine with the Y-axis array, table one to define the points of the first piece-wise linear curve. Valid = any float |
| Y1 | REAL | array | Y-axis array, table one. Combine with the X-axis array, table one to define the points of the first piece-wise linear curve. Valid = any float |
| X2 | REAL | array | (optional) X-axis array, table two. Combine with the Y-axis array, table two to define the points of the second piece-wise linear curve. Valid = any float |
| Y2 | REAL | array | (optional) Y-axis array, table two. Combine with the X-axis array, table two to define the points of the second piece-wise linear curve. Valid = any float |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| FGEN tag | unknown | unknown | unknown | not stated | — | — |
| In | unknown | unknown | unknown | not stated | — | Valid = any float |
| X1 | unknown | unknown | unknown | not stated | — | Valid = any float |
| Y1 | unknown | unknown | unknown | not stated | — | Valid = any float |
| X2 | unknown | unknown | unknown | no | — | Valid = any float |
| Y2 | unknown | unknown | unknown | no | — | Valid = any float |

<a id="table-2"></a>

### Function Block — operands (table-2)

Language: FBD; form: unspecified; instruction: FGEN.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| FGEN tag | FUNCTION_ GENERATOR | structure | FGEN structure |
| X1 | REAL | array | X-axis array, table one. Combine with the Y-axis array, table one to define the points of the first piece-wise linear curve. Valid = any float |
| Y1 | REAL | array | Y-axis array, table one. Combine with the X-axis array, table one to define the points of the first piece-wise linear curve. Valid = any float |
| X2 | REAL | array | (optional) X-axis array, table two. Combine with the Y-axis array, table two to define the points of the second piece-wise linear curve. Valid = any float |
| Y2 | REAL | array | (optional) Y-axis array, table two. Combine with the X-axis array, table two to define the points of the second piece-wise linear curve. Valid = any float |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| FGEN tag | unknown | unknown | unknown | not stated | — | — |
| X1 | unknown | unknown | unknown | not stated | — | Valid = any float |
| Y1 | unknown | unknown | unknown | not stated | — | Valid = any float |
| X2 | unknown | unknown | unknown | no | — | Valid = any float |
| Y2 | unknown | unknown | unknown | no | — | Valid = any float |

<a id="table-3"></a>

### Structured Text — operands (table-3)

Language: ST; form: instruction; instruction: FGEN.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| FGEN tag | FUNCTION_ GENERATOR | structure | FGEN structure |
| X1 | REAL | array | X-axis array, table one. Combine with the Y-axis array, table one to define the points of the first piece-wise linear curve. Valid = any float |
| Y1 | REAL | array | Y-axis array, table one. Combine with the X-axis array, table one to define the points of the first piece-wise linear curve. Valid = any float |
| X2 | REAL | array | (optional) X-axis array, table two. Combine with the Y-axis array, table two to define the points of the second piece-wise linear curve. Valid = any float |
| Y2 | REAL | array | (optional) Y-axis array, table two. Combine with the X-axis array, table two to define the points of the second piece-wise linear curve. Valid = any float |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| FGEN tag | unknown | unknown | unknown | not stated | — | — |
| X1 | unknown | unknown | unknown | not stated | — | Valid = any float |
| Y1 | unknown | unknown | unknown | not stated | — | Valid = any float |
| X2 | unknown | unknown | unknown | no | — | Valid = any float |
| Y2 | unknown | unknown | unknown | no | — | Valid = any float |

<a id="table-4"></a>

### FUNCTION_GENERATOR Structure — members (table-4)

Language: ST; form: instruction; instruction: FGEN; structure: FUNCTION_GENERATOR.

| Input Parameter | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If false, the instruction does not execute and outputs are not updated. Default is true. |
| In | REAL | The analog signal input to the instruction. Valid = any float Default = 0.0 |
| XY1Size | DINT | Number of points in the piece-wise linear curve to use from table one. If the value is less than one and Select is cleared, the instruction sets the appropriate bit in Status and the output is not changed. Valid = 1 to (smallest of X1 and Y1 array sizes) Default = 1 |
| XY2Size | DINT | Number of points in the piece-wise linear curve to use from table two. If the value is less than one and Select is set, the instruction sets the appropriate bit in Status and the output is not changed. Valid = 0 to (smallest of X2 and Y2 array sizes) Default = 0 |
| Select | BOOL | This input determines which table to use. When cleared, the instruction uses table one; when set, the instruction uses table two. Default is cleared. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is true. | — |
| In | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| XY1Size | input | read | source-label | not stated | Default = 1 | Valid = 1 to (smallest of X1 and Y1 array sizes) Default = 1 |
| XY2Size | input | read | source-label | not stated | Default = 0 | Valid = 0 to (smallest of X2 and Y2 array sizes) Default = 0 |
| Select | input | read | source-label | not stated | Default is cleared. | — |

<a id="table-5"></a>

### FUNCTION_GENERATOR Structure — members (table-5)

Language: ST; form: instruction; instruction: FGEN; structure: FUNCTION_GENERATOR.

| Output Parameter | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if instruction is enabled. Cleared to false on overflow |
| Out | REAL | Output of the instruction. |
| Status | DINT | Status of the function block. |
| InstructFault (Status.0) | BOOL | Instruction generated a fault. |
| XY1SizeInv (Status.1) | BOOL | Size of table 1 is invalid or not compatible with the array size. |
| XY2SizeInv (Status.2) | BOOL | Size of table 2 is invalid or not compatible with the array size. |
| XisOutofOrder (Status.3) | BOOL | The X parameters are not sorted. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| Out | output | write | source-label | not stated | — | — |
| Status | output | write | source-label | not stated | — | — |
| InstructFault (Status.0) | output | write | source-label | not stated | — | — |
| XY1SizeInv (Status.1) | output | write | source-label | not stated | — | — |
| XY2SizeInv (Status.2) | output | write | source-label | not stated | — | — |
| XisOutofOrder (Status.3) | output | write | source-label | not stated | — | — |

## Interface notes

- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/proc-drives-proc-control/fgen.html` — SHA-256 `dc11fe839b1f17069769a0fd2eaa18a55cbde92e5282688b53adfbd74ac50fde`
  - Instruction Set → proc-drives-proc-control → Function Generator (FGEN)
