# Jump to External Routine (JXR)

Logix Designer v34 · instruction

The JXR instruction executes an external routine.

This information applies to the SoftLogix 5800 controller only.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available for function block. |
| ST | unavailable | Structured Text; This instruction is not available for structured text. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1 | table-2 |
| FBD | unspecified |  |  |
| ST | instruction |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram — operands (table-1)

Language: RLL; form: instruction; instruction: JXR.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| External routine name | ROUTINE | Name | External routine to execute |
| External routine control | EXT_ROUTINE_CONTROL | Tag | Control structure |
| Parameter | BOOL SINT INT DINT REAL structure | Immediate Tag Array tag | Data from this routine that you want to copy to a variable in the external routine Parameters are optional. Enter multiple parameters, if needed. You can have as many as 10 parameters. |
| Return parameter | BOOL SINT INT DINT REAL | Tag | Tag in this routine to which you want to copy a result of the external routine The return parameter is optional. You can have only one return parameter |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| External routine name | unknown | unknown | unknown | not stated | — | — |
| External routine control | unknown | unknown | unknown | not stated | — | — |
| Parameter | unknown | unknown | unknown | no | — | — |
| Return parameter | unknown | unknown | unknown | no | — | — |

<a id="table-2"></a>

### EXT_ROUTINE_CONTROL Structure — members (table-2)

Language: RLL; form: instruction; instruction: JXR; structure: EXT_ROUTINE_CONTROL.

| Mnemonic | Data Type | Description | Implementation |
| --- | --- | --- | --- |
| ErrorCode | SINT | If an error occurs, this value identifies the error. Valid values are from 0-255. | There are no predefined error codes. The developer of the external routine must provide the error codes. |
| NumParams | SINT | This value indicates the number of parameters associated with this instruction. | Display only - this information is derived from the instruction entry. |
| ParameterDefs | EXT_ROUTINE_ PARAMETERS[10] | This array contains definitions of the parameters to pass to the external routine. The instruction can pass as many as 10 parameters. | Display only - this information is derived from the instruction entry. |
| ReturnParamDef | EXT_ROUTIN_ PARAMETERS | This value contains definitions of the return parameter from the external routine. There is only one return parameter. | Display only - this information is derived from the instruction entry. |
| EN | BOOL | When set, the enable bit indicates that the JXR instruction is enabled. | The external routine sets this bit. |
| ReturnsValue | BOOL | If set, this bit indicates that a return parameter was entered for the instruction. If cleared, this bit indicates that no return parameter was entered for the instruction. | Display only - this information is derived from the instruction entry. |
| DN | BOOL | The done bit is set when the external routine has executed once to completion. | The external routine sets this bit. |
| ER | BOOL | The error bit is set if an error occurs. The instruction stops executing until the program clears the error bit. | The external routine sets this bit. |
| FirstScan | BOOL | This bit identifies whether this is the first scan after switching the controller to Run mode. Use FirstScan to initialize the external routine, if needed. | The controller sets this bit to reflect scan status. |
| EnableOut | BOOL | Enable output. | The external routine sets this bit. |
| EnableIn | BOOL | Enable input. | The controller sets this bit to reflect rung-condition-in. The instruction executes regardless of rung condition. The developer of the external routine should monitor this status and act accordingly. |
| User1 | BOOL | These bits are available for the user. The controller does not initialize these bits. | Either the external routine or the user program can set these bits. |
| User0 | BOOL | These bits are available for the user. The controller does not initialize these bits. | Either the external routine or the user program can set these bits. |
| ScanType1 | BOOL | These bits identify the current scan type: | The controller sets these bits to reflect scan status. |
| ScanType0 | BOOL | These bits identify the current scan type: | The controller sets these bits to reflect scan status. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| ErrorCode | unknown | unknown | unknown | not stated | — | — |
| NumParams | unknown | unknown | unknown | not stated | — | — |
| ParameterDefs | unknown | unknown | unknown | not stated | — | — |
| ReturnParamDef | unknown | unknown | unknown | not stated | — | — |
| EN | unknown | unknown | unknown | not stated | — | — |
| ReturnsValue | unknown | unknown | unknown | not stated | — | — |
| DN | unknown | unknown | unknown | not stated | — | — |
| ER | unknown | unknown | unknown | not stated | — | — |
| FirstScan | unknown | unknown | unknown | not stated | — | — |
| EnableOut | unknown | unknown | unknown | not stated | — | — |
| EnableIn | unknown | unknown | unknown | not stated | — | — |
| User1 | unknown | unknown | unknown | not stated | — | — |
| User0 | unknown | unknown | unknown | not stated | — | — |
| ScanType1 | unknown | unknown | unknown | not stated | — | — |
| ScanType0 | unknown | unknown | unknown | not stated | — | — |

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14692.htm` — SHA-256 `d1cf4afae9edc66778ac42eb2115e030636443663da4613b99198384a0396665`
  - Instruction Set → Program Control Instructions → Jump to External Routine (JXR)
