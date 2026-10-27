# Enhanced Select (ESEL)

Logix Designer v34 · instruction

The ESEL instruction lets you select one of as many as six inputs.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | unavailable | Ladder Diagram; This instruction is not available in ladder diagram logic. |
| FBD | documented | Function Block |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction |  |  |
| FBD | unspecified | table-1 | table-2, table-3 |
| ST | instruction | table-4 | table-2, table-3 |

## Source syntax

**ST**

```text
ESEL(ESEL_tag);
```

| ESEL argument | Position | Matching source fields |
| --- | --- | --- |
| ESEL_tag | 1 | table-1 row 1; table-4 row 1 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Function Block — operands (table-1)

Language: FBD; form: unspecified; instruction: ESEL.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| ESEL tag | SELECT_ENHANCED | Structure | ESEL structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| ESEL tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### SELECT_ENHANCED Structure — members (table-2)

Language: FBD; form: unspecified; instruction: ESEL; structure: SELECT_ENHANCED.

| Input Parameter | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If false, the instruction does not execute and outputs are not updated. Default is true. |
| In1 | REAL | The first analog signal input to the instruction. Valid = any float Default = 0.0 |
| In2 | REAL | The second analog signal input to the instruction. Valid = any float Default = 0.0 |
| In3 | REAL | The third analog signal input to the instruction. Valid = any float Default = 0.0 |
| In4 | REAL | The fourth analog signal input to the instruction. Valid = any float Default = 0.0 |
| In5 | REAL | The fifth analog signal input to the instruction. Valid = any float Default = 0.0 |
| In6 | REAL | The sixth analog signal input to the instruction. Valid = any float Default = 0.0 |
| In1Fault | BOOL | Bad health indicator for In1. If In1 is read from an analog input, then In1Fault is normally controlled by the fault status on the analog input. If all the InnFault inputs are true, the instruction sets the appropriate bit in Status, the control algorithm is not executed, and Out is not updated. Default = false |
| In2Fault | BOOL | Bad health indicator for In2. If In2 is read from an analog input, then In2Fault is normally controlled by the fault status on the analog input. If all the InnFault inputs are true, the instruction sets the appropriate bit in Status, the control algorithm is not executed, and Out is not updated. Default = false |
| In3Fault | BOOL | Bad health indicator for In3. If In3 is read from an analog input, then In3Fault is normally controlled by the fault status on the analog input. If all the InnFault inputs are true, the instruction sets the appropriate bit in Status, the control algorithm is not executed, and Out is not updated. Default = false |
| In4Fault | BOOL | Bad health indicator for In4. If In4 is read from an analog input, then In4Fault is normally controlled by the fault status on the analog input. If all the InnFault inputs are true, the instruction sets the appropriate bit in Status, the control algorithm is not executed, and Out is not updated. Default = false |
| In5Fault | BOOL | Bad health indicator for In5. If In5 is read from an analog input, then In5Fault is normally controlled by the fault status on the analog input. If all the InnFault inputs are true, the instruction sets the appropriate bit in Status, the control algorithm is not executed, and Out is not updated. Default = false |
| In6Fault | BOOL | Bad health indicator for In6. If In6 is read from an analog input, then In6Fault is normally controlled by the fault status on the analog input. If all the InnFault inputs are true, the instruction sets the appropriate bit in Status, the control algorithm is not executed, and Out is not updated. Default = false |
| InsUsed | DINT | Number of inputs used. This defines the number of inputs the instruction uses. The instruction considers only In1 through InInsUsed in high select, low select, median select, and average select modes. If this value is invalid, the instruction sets the appropriate bit in status. The instruction does not update Out if InsUsed is invalid and if the instruction is not in manual select mode and if Override is cleared. Valid =1 to 6 Default = 1 |
| Selector Mode | DINT | Selector mode input. This value determines the action of the instruction. 0 = manual select 1 = High select 2 = Low select 3 = Median select 4 = Average select If this value is invalid, the instruction sets the appropriate bit in Status and does not update Out. Valid = 0 to 4 Default = 0 |
| ProgSelector | DINT | Program selector input. When the selector mode is manual select and the instruction is in Program control, ProgSelector determines which input (In1-In6) to move into Out. If ProgSelector = 0, the instruction does not update Out. If ProgSelector is invalid, the instruction sets the appropriate bit in Status. If invalid and the instruction is in Program control, and the selector mode is manual select or Override is set, the instruction does not update. Out. Valid = 0 to 6 Default = 0 |
| OperSelector | DINT | Operator selector input. When the selector mode is manual select and the instruction is in Operator control, OperSelector determines which input (In1-In6) to move into Out. If OperSelector = 0, the instruction does not update Out. If OperSelector is invalid, the instruction sets the appropriate bit in Status. If invalid and the instruction is in Operator control, and the selector mode is manual select or Override is set, the instruction does not update Out. Valid = 0 to 6 Default = 0 |
| ProgProgReq | BOOL | Program program request. Set to true by the user program to request Program control. Ignored if ProgOperReq is true. Holding this true and ProgOperReq false locks the instruction into Program control. Default is false. |
| ProgOperReq | BOOL | Program operator request. Set to true by the user program to request Operator control. Holding this true locks the instruction into Operator control. Default is false. |
| ProgOverrideReq | BOOL | Program override request. Set to true by the user program to request the device to enter Override mode. In Override mode, the instruction will act as a manual select. Default is false. |
| OperProgReq | BOOL | Operator program request. Set to true by the operator interface to request Program control. The instruction clears this input to false. Default is false. |
| OperOperReq | BOOL | Operator operator request. Set to true by the operator interface to request Operator control. The instruction clears this input to false. Default is false. |
| ProgValueReset | BOOL | Reset program control values. When true, all the program request inputs are cleared to false on each execution of the instruction. Default is false. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is true. | — |
| In1 | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| In2 | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| In3 | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| In4 | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| In5 | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| In6 | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| In1Fault | input | read | source-label | not stated | Default = false | — |
| In2Fault | input | read | source-label | not stated | Default = false | — |
| In3Fault | input | read | source-label | not stated | Default = false | — |
| In4Fault | input | read | source-label | not stated | Default = false | — |
| In5Fault | input | read | source-label | not stated | Default = false | — |
| In6Fault | input | read | source-label | not stated | Default = false | — |
| InsUsed | input | read | source-label | not stated | Default = 1 | Valid =1 to 6 Default = 1 |
| Selector Mode | input | read | source-label | not stated | Default = 0 | Valid = 0 to 4 Default = 0 |
| ProgSelector | input | read | source-label | not stated | Default = 0 | Valid = 0 to 6 Default = 0 |
| OperSelector | input | read | source-label | not stated | Default = 0 | Valid = 0 to 6 Default = 0 |
| ProgProgReq | input | read | source-label | not stated | Default is false. | — |
| ProgOperReq | input | read | source-label | not stated | Default is false. | — |
| ProgOverrideReq | input | read | source-label | not stated | Default is false. | — |
| OperProgReq | input | read | source-label | not stated | Default is false. | — |
| OperOperReq | input | read | source-label | not stated | Default is false. | — |
| ProgValueReset | input | read | source-label | not stated | Default is false. | — |

<a id="table-3"></a>

### SELECT_ENHANCED Structure — members (table-3)

Language: FBD; form: unspecified; instruction: ESEL; structure: SELECT_ENHANCED.

| Output Parameter | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if instruction is enabled. Cleared to false if Out overflows. |
| Out | REAL | The calculated output of the algorithm. |
| SelectedIn | DINT | Number of input selected. The instruction uses this value to display the number of the input currently being placed into the output. If the selector mode is average select, the instruction sets SelectedIn = 0. |
| ProgOper | BOOL | Program/Operator control indicator. Set to true when in Program control. Cleared to false when in Operator control. |
| Override | BOOL | Override mode. Set to true when the instruction is in Override mode. |
| Status | DINT | Status of the function block. |
| InstructFault (Status.0) | BOOL | The instruction detected one of the following execution errors. This is not a minor or major controller error. Check the remaining status bits to determine what occurred. |
| InsFaulted (Status.1) | BOOL | InnFault inputs for all the used Inn inputs are true. |
| InsUsedInv (Status.2) | BOOL | Invalid InsUsed value. |
| SelectorModeInv (Status.3) | BOOL | Invalid SelectorMode value. |
| ProgSelectorInv (Status.4) | BOOL | Invalid ProgSelector value. |
| OperSelectorInv (Status.5) | BOOL | Invalid OperSelector value. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| Out | output | write | source-label | not stated | — | — |
| SelectedIn | output | write | source-label | not stated | — | — |
| ProgOper | output | write | source-label | not stated | — | — |
| Override | output | write | source-label | not stated | — | — |
| Status | output | write | source-label | not stated | — | — |
| InstructFault (Status.0) | output | write | source-label | not stated | — | — |
| InsFaulted (Status.1) | output | write | source-label | not stated | — | — |
| InsUsedInv (Status.2) | output | write | source-label | not stated | — | — |
| SelectorModeInv (Status.3) | output | write | source-label | not stated | — | — |
| ProgSelectorInv (Status.4) | output | write | source-label | not stated | — | — |
| OperSelectorInv (Status.5) | output | write | source-label | not stated | — | — |

<a id="table-4"></a>

### Structured Text — operands (table-4)

Language: ST; form: instruction; instruction: ESEL.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| ESEL tag | SELECT_ENHANCED | structure | ESEL structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| ESEL tag | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14821.htm` — SHA-256 `f43615ba8effdeab43f380e0aa58701d2cf3d532314234b0894dc8da22a11d62`
  - Instruction Set → Select/Limit Instructions → Enhanced Select (ESEL)
- `19282.htm` — SHA-256 `6ad2a7a952e1a5a120d12d8605d9a38dde6908da1aa061df53f8104687aaa7c9`
  - Instruction Set → Select/Limit Instructions → Enhanced Select (ESEL)
