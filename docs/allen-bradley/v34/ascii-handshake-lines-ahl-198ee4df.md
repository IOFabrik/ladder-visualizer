# ASCII Handshake Lines (AHL)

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
AHL(Channel,ANDMask,ORMask,SerialPortControl);
```

| AHL argument | Position | Matching source fields |
| --- | --- | --- |
| Channel | 1 | table-2 row 1; table-3 row 1 |
| ANDMask | 2 | table-2 row 2; table-3 row 2 |
| ORMask | 3 | table-2 row 3; table-3 row 3 |
| SerialPortControl | 4 | table-2 row 4; table-3 row 4 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Ladder Diagram — operands (table-2)

Language: RLL; form: instruction; instruction: AHL.

| Operand | Type | Format | Description | Description |
| --- | --- | --- | --- | --- |
| Channel | DINT | immediate tag | 0 | 0 |
| ANDMask | DINT | immediate tag | Refer to the Description | Refer to the Description |
| ORMask | DINT | immediate tag | Refer to the Description | Refer to the Description |
| SerialPort Control | SERIAL_PORT_CONTROL | tag | Tag that controls the operation | Tag that controls the operation |
| Channel Status (Decimal) | DINT | immediate | 0 During execution, displays the status of the control lines. | 0 During execution, displays the status of the control lines. |
| Channel Status (Decimal) | DINT | immediate | For the status of this control line: | Examine this bit: |
| Channel Status (Decimal) | DINT | immediate | CTS | 0 |
| Channel Status (Decimal) | DINT | immediate | RTS | 1 |
| Channel Status (Decimal) | DINT | immediate | DSR | 2 |
| Channel Status (Decimal) | DINT | immediate | DCD | 3 |
| Channel Status (Decimal) | DINT | immediate | DTR | 4 |
| Channel Status (Decimal) | DINT | immediate | Received the XOFF character | 5 |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Channel | unknown | unknown | unknown | not stated | — | — |
| ANDMask | unknown | unknown | unknown | not stated | — | — |
| ORMask | unknown | unknown | unknown | not stated | — | — |
| SerialPort Control | unknown | unknown | unknown | not stated | — | — |
| Channel Status (Decimal) | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### Structured Text — operands (table-3)

Language: ST; form: instruction; instruction: AHL.

| Operand | Type | Format | Description | Description |
| --- | --- | --- | --- | --- |
| Channel | DINT | immediate tag | 0 | 0 |
| ANDMask | DINT | immediate tag | Refer to the Description | Refer to the Description |
| ORMask | DINT | immediate tag | Refer to the Description | Refer to the Description |
| SerialPort Control | SERIAL_PORT_CONTROL | tag | Tag that controls the operation | Tag that controls the operation |
| Channel Status (Decimal) | DINT | immediate | 0 During execution, displays the status of the control lines. | 0 During execution, displays the status of the control lines. |
| Channel Status (Decimal) | DINT | immediate | For the status of this control line: | Examine this bit: |
| Channel Status (Decimal) | DINT | immediate | CTS | 0 |
| Channel Status (Decimal) | DINT | immediate | RTS | 1 |
| Channel Status (Decimal) | DINT | immediate | DSR | 2 |
| Channel Status (Decimal) | DINT | immediate | DCD | 3 |
| Channel Status (Decimal) | DINT | immediate | DTR | 4 |
| Channel Status (Decimal) | DINT | immediate | Received the XOFF character | 5 |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Channel | unknown | unknown | unknown | not stated | — | — |
| ANDMask | unknown | unknown | unknown | not stated | — | — |
| ORMask | unknown | unknown | unknown | not stated | — | — |
| SerialPort Control | unknown | unknown | unknown | not stated | — | — |
| Channel Status (Decimal) | unknown | unknown | unknown | not stated | — | — |

<a id="table-4"></a>

### SERIAL_PORT_CONTROL Structure — members (table-4)

Language: ST; form: instruction; instruction: AHL; structure: SERIAL_PORT_CONTROL.

| Mnemonic | Data Type | Description |
| --- | --- | --- |
| .EN | BOOL | The enable bit indicates the instruction is enabled. |
| .EU | BOOL | The queue bit indicates the instruction enter the ASCII queue. |
| .DN | BOOL | The done bit indicates the instruction is done, but it is asynchronous to the logic scan. |
| .RN | BOOL | The run bit indicates the instruction is executing. |
| .EM | BOOL | The empty bit indicates the instruction is done, but it is synchronous to the logic scan. |
| .ER | BOOL | The error bit indicates when the instruction fails (errors). |
| .FD | BOOL | The found bit does not apply to this instruction. |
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

- ST / instruction: You can specify the Channel Status value by accessing the .POS member of the SERIAL_PORT_CONTROL structure, rather than by including the value in the operand list.
- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Related reference topics

- [ASCII Test for Buffer Line (ABL)](ascii-test-for-buffer-line-abl-d613daee.md)
- [ASCII Chars in Buffer (ACB)](ascii-chars-in-buffer-acb-786ac1dd.md)
- [ASCII Clear Buffer (ACL)](ascii-clear-buffer-acl-4ad5d70b.md)
- [ASCII Read (ARD)](ascii-read-ard-de2922af.md)
- [ASCII Read Line (ARL)](ascii-read-line-arl-d3935683.md)
- [ASCII Write Append (AWA)](ascii-write-append-awa-65313c08.md)
- [ASCII Write (AWT)](ascii-write-awt-2facd4b4.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14557.htm` — SHA-256 `162edd57199ed87326af18bf55ce2af3105813430e57ffdcf121a7c96fe40357`
  - Instruction Set → ASCII Serial Port Instructions → ASCII Handshake Lines (AHL)
- `19175.htm` — SHA-256 `7ac11c05ad4eb12687e3326dd78ea9e0a77531b61251d7754a72e43c9d32c572`
  - Instruction Set → ASCII Serial Port Instructions → ASCII Handshake Lines (AHL)
