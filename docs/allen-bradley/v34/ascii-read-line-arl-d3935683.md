# ASCII Read Line (ARL)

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
ARL(Channel,Destination,SerialPortControl);
```

| ARL argument | Position | Matching source fields |
| --- | --- | --- |
| Channel | 1 | table-2 row 1; table-3 row 1 |
| Destination | 2 | table-2 row 2; table-3 row 2 |
| SerialPortControl | 3 | table-2 row 3; table-3 row 3 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Ladder Diagram — operands (table-2)

Language: RLL; form: instruction; instruction: ARL.

| Operand | Type | Format | Description | Notes |
| --- | --- | --- | --- | --- |
| Channel | DINT | immediate tag | 0 |  |
| Destination | String type SINT INT DINT | tag | tag into which the characters are moved (i.e., read) For a string type, enter the name of the tag. For a SINT, INT, or DINT array, enter the first element of the array. | If you want to compare, convert, or manipulate the characters, enter a string type tag. String types are: default STRING data type any new string type you create |
| SerialPort Control | SERIAL_PORT_CONTROL | tag | tag that controls the operation |  |
| Serial Port Control Length | DINT | immediate | maximum number of characters to read if no termination characters are found. | Enter the maximum number of characters that any message will contain (i.e., when to stop reading if no termination characters are found). For example, if messages range from 3 to 6 characters in length, enter 6. The Serial Port Control Length must be less than or equal to the size of the Destination. If you want to set the Serial Port Control Length equal to the size of the Destination, enter 0. |
| Characters Read | DINT | immediate | 0 | During execution, displays the number of characters that were read |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Channel | unknown | unknown | unknown | not stated | — | — |
| Destination | unknown | unknown | unknown | not stated | — | — |
| SerialPort Control | unknown | unknown | unknown | not stated | — | — |
| Serial Port Control Length | unknown | unknown | unknown | not stated | — | — |
| Characters Read | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### Structured Text — operands (table-3)

Language: ST; form: instruction; instruction: ARL.

| Operand | Type | Format | Description | Notes |
| --- | --- | --- | --- | --- |
| Channel | DINT | immediate tag | 0 |  |
| Destination | String type SINT INT DINT | tag | tag into which the characters are moved (i.e., read) For a string type, enter the name of the tag. For a SINT, INT, or DINT array, enter the first element of the array. | If you want to compare, convert, or manipulate the characters, enter a string type tag. String types are: default STRING data type any new string type you create |
| SerialPort Control | SERIAL_PORT_CONTROL | tag | tag that controls the operation |  |
| Serial Port Control Length | DINT | immediate | maximum number of characters to read if no termination characters are found. | Enter the maximum number of characters that any message will contain (i.e., when to stop reading if no termination characters are found). For example, if messages range from 3 to 6 characters in length, enter 6. The Serial Port Control Length must be less than or equal to the size of the Destination. If you want to set the Serial Port Control Length equal to the size of the Destination, enter 0. |
| Characters Read | DINT | immediate | 0 | During execution, displays the number of characters that were read |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Channel | unknown | unknown | unknown | not stated | — | — |
| Destination | unknown | unknown | unknown | not stated | — | — |
| SerialPort Control | unknown | unknown | unknown | not stated | — | — |
| Serial Port Control Length | unknown | unknown | unknown | not stated | — | — |
| Characters Read | unknown | unknown | unknown | not stated | — | — |

<a id="table-4"></a>

### SERIAL_PORT_CONTROL Structure — members (table-4)

Language: ST; form: instruction; instruction: ARL; structure: SERIAL_PORT_CONTROL.

| Mnemonic | Data Type | Description |
| --- | --- | --- |
| .EN | BOOL | The enable bit indicates the instruction is enabled. |
| .EU | BOOL | The queue bit indicates the instruction entered the ASCII queue. |
| .DN | BOOL | The done bit indicates the instruction is done, but it is asynchronous to the logic scan. |
| .RN | BOOL | The run bit indicates the instruction is executing. |
| .EM | BOOL | The empty bit indicates the instruction is done, but it is synchronous to the logic scan. |
| .ER | BOOL | The error bit indicates when the instruction fails (errors). |
| .FD | BOOL | The found bit does not apply to this instruction. |
| .LEN | DINT | The length indicates the maximum number of characters to move to the destination (i.e., when to stop reading if no termination characters are found). |
| .POS | DINT | The position displays the number of characters that were read. |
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
| .LEN | unknown | unknown | unknown | not stated | — | — |
| .POS | unknown | unknown | unknown | not stated | — | — |
| .ERROR | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- ST / instruction: However, you specify the Serial Port Control Length and the Characters Read values by accessing the .LEN and .POS members of the SERIAL_PORT_CONTROL structure, rather than by including the values in the operand list.
- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Related reference topics

- [ASCII Test for Buffer Line (ABL)](ascii-test-for-buffer-line-abl-d613daee.md)
- [ASCII Chars in Buffer (ACB)](ascii-chars-in-buffer-acb-786ac1dd.md)
- [ASCII Clear Buffer (ACL)](ascii-clear-buffer-acl-4ad5d70b.md)
- [ASCII Handshake Lines (AHL)](ascii-handshake-lines-ahl-198ee4df.md)
- [ASCII Read (ARD)](ascii-read-ard-de2922af.md)
- [ASCII Write Append (AWA)](ascii-write-append-awa-65313c08.md)
- [ASCII Write (AWT)](ascii-write-awt-2facd4b4.md)
- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14556.htm` — SHA-256 `bf2dba2ba4c3667a2672252b4e37efbf0464e935f37bdf67aa49ab338f783085`
  - Instruction Set → ASCII Serial Port Instructions → ASCII Read Line (ARL)
- `19177.htm` — SHA-256 `a8faee367d7303249a2adc4b40afd905f8e995ec77381ac0848a9e0aee569103`
  - Instruction Set → ASCII Serial Port Instructions → ASCII Read Line (ARL)
