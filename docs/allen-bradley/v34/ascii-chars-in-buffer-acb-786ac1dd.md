# ASCII Chars in Buffer (ACB)

Logix Designer v34 · instruction

This instruction is compatible with Studio 5000 Logix Emulate controllers only.


## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-2 | table-4 |
| FBD | unspecified |  |  |
| ST | instruction | table-3 | table-4 |

## Source syntax

**ST**

```text
ACB(Channel,SerialPortControl);
```

| ACB argument | Position | Matching source fields |
| --- | --- | --- |
| Channel | 1 | table-2 row 1; table-3 row 1 |
| SerialPortControl | 2 | table-2 row 2; table-3 row 2 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Ladder Diagram — operands (table-2)

Language: RLL; form: instruction; instruction: ACB.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| Channel | DINT | immediate tag | 0 |
| SerialPort Control | SERIAL_PORT_CONTROL | tag | tag that controls the operation |
| Character Count | DINT | immediate | 0 During execution, displays the number of characters in the buffer, including the first set of termination characters. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Channel | unknown | unknown | unknown | not stated | — | — |
| SerialPort Control | unknown | unknown | unknown | not stated | — | — |
| Character Count | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### Structured Text — operands (table-3)

Language: ST; form: instruction; instruction: ACB.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| Channel | DINT | immediate tag | 0 |
| SerialPort Control | SERIAL_PORT_CONTROL | tag | tag that controls the operation |
| Character Count | DINT | immediate | 0 During execution, displays the number of characters in the buffer, including the first set of termination characters. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Channel | unknown | unknown | unknown | not stated | — | — |
| SerialPort Control | unknown | unknown | unknown | not stated | — | — |
| Character Count | unknown | unknown | unknown | not stated | — | — |

<a id="table-4"></a>

### SERIAL_PORT_CONTROL Structure — members (table-4)

Language: ST; form: instruction; instruction: ACB; structure: SERIAL_PORT_CONTROL.

| Mnemonic | Data Type | Description |
| --- | --- | --- |
| .EN | BOOL | The enable bit indicates the instruction is enabled. |
| .EU | BOOL | The queue indicates the instruction entered the ASCII queue. |
| .DN | BOOL | The done bit indicates when the instruction is done, but it is asynchronous to the logic scan. |
| .RN | BOOL | The run bit indicates the instruction is executing. |
| .EM | BOOL | The empty bit indicates the instruction is done, but it is synchronous to the logic scan. |
| .ER | BOOL | The error bit indicates when the instruction fails (errors). |
| .FD | BOOL | The found bit indicates the instruction found a character. |
| .POS | DINT | The position determines the number of characters in the buffer, up to and including the first set of termination characters. |
| .ERROR | DINT | The error contains a hexadecimal value that identifies the cause of an error. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| .EN | unknown | unknown | unknown | not stated | — | — |
| .EU | unknown | unknown | unknown | not stated | — | — |
| .DN | unknown | unknown | unknown | not stated | — | — |
| .RN | unknown | unknown | unknown | not stated | — | — |
| .EM | unknown | unknown | unknown | not stated | — | — |
| .ER | unknown | unknown | unknown | not stated | — | — |
| .FD | unknown | unknown | unknown | not stated | — | — |
| .POS | unknown | unknown | unknown | not stated | — | — |
| .ERROR | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- ST / instruction: You can specify the Character Count value by accessing the .POS member of the SERIAL_PORT_CONTROL structure, rather than by including the value in the operand list.
- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14560.htm` — SHA-256 `e40e97d584316cf6fbd084fbd31c99beceb1111b3fab29b88848f39dcba736ba`
  - Instruction Set → ASCII Serial Port Instructions → ASCII Chars in Buffer (ACB)
- `19162.htm` — SHA-256 `303e473670c868669f8436360246819858c2cf2585ee0536c2f48112cd0daa5a`
  - Instruction Set → ASCII Serial Port Instructions → ASCII Chars in Buffer (ACB)
