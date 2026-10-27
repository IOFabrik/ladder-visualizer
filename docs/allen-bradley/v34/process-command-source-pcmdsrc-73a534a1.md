# Process Command Source (PCMDSRC)

Logix Designer v34 · instruction

The Process Command Source (PCMDSRC) instruction selects the command source for a device.

This information applies to the ControlLogix 5380P and 5580P controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | documented | Function Block Diagram |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-2 | table-3, table-4 |
| FBD | unspecified | table-2 | table-3, table-4 |
| ST | instruction | table-2 | table-3, table-4 |

## Source syntax

**ST**

```text
PCMDSRC (PCMDSRC tag);
```

| PCMDSRC argument | Position | Matching source fields |
| --- | --- | --- |
| PCMDSRC tag | 1 | No documented matching type/role |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Configuration Operands — operands (table-2)

Language: shared or unspecified; form: unspecified; instruction: PCMDSRC.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| PlantPAx Control | P_COMMAND_SOURCE | tag | Data structure required for proper operation of the instruction. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| PlantPAx Control | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### P_COMMAND_SOURCE Structure — members (table-3)

Language: shared or unspecified; form: unspecified; instruction: PCMDSRC; structure: P_COMMAND_SOURCE.

| Input Members | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. Ladder Diagram: Corresponds to the rung condition. Default is true. |
| Inp_OwnerCmd | DINT | Owner device command: 0 = None, Inp_OwnerCmd.10 = Operator Lock, Inp_OwnerCmd.11 = Operator Unlock, Inp_OwnerCmd.12 = Program Lock, Inp_OwnerCmd.13 = Program Unlock, Inp_OwnerCmd.14 = Acquire Maintenance, Inp_OwnerCmd.15 = Release Maintenance, Inp_OwnerCmd.16 = Acquire External, Inp_OwnerCmd.17 = Release External, Inp_OwnerCmd.29 = Echo. Default is 0. |
| Inp_InitializeReq | BOOL | 1 = Request to initialize the instruction. The instruction is normally initialized in instruction first run. Use this request when re-initialization is needed. The instruction clears this operand automatically. Default is true. |
| Inp_Hand | BOOL | 1 = Acquire Hand (typically permanently set to local), 0 = Release Hand. Default is false. |
| Inp_Ovrd | BOOL | 1 = Acquire Override (higher priority program logic), 0 = Release Override. Default is false. |
| Inp_ExtInh | BOOL | 1 = Inhibit External acquisition, 0 = Allow External acquisition. Default is true. |
| Cfg_HasOper | BOOL | 1 = Operator (unlocked) exists, can be selected. Default is true. |
| Cfg_HasOperLocked | BOOL | 1 = Operator Locked exists, can be selected. Default is true. |
| Cfg_HasProg | BOOL | 1 = Program (unlocked) exists, can be selected. Default is true. |
| Cfg_HasProgLocked | BOOL | 1 = Program Locked exists, can be selected. Default is true. |
| Cfg_HasExt | BOOL | 1 = External exists, can be selected. Default is false. |
| Cfg_HasMaint | BOOL | 1 = Maintenance exists, can be selected. Default is true. |
| Cfg_HasMaintOoS | BOOL | 1 = Maintenance Out of Service exists, can be selected. Default is true. |
| Cfg_OvrdOverLock | BOOL | 1 = Override supersedes Program/Operator Lock, 0 = Do not override Lock. Default is true. |
| Cfg_ExtOverLock | BOOL | 1 = External supersedes Program/Operator Lock, 0 = Do not override Lock. Default is false. |
| Cfg_ProgPwrUp | BOOL | 1 = Power up to Program, 0 = Power up to Operator. Default is false. |
| Cfg_ProgNormal | BOOL | Normal Source: 1 = Program if no requests, 0 = Operator if no requests. Default is false. |
| Cfg_PCmdPriority | BOOL | Command priority. 1 = Program commands win, 0 = Operator commands win. Default is false. |
| Cfg_PCmdProgAsLevel | BOOL | 1 = PCmd_Prog used as a Level. Default is false. |
| Cfg_PCmdLockAsLevel | BOOL | 1 = PCmd_Lock used as a Level (1=Lock, 0=Unlock). Default is false. |
| Cfg_ExtAcqAsLevel | BOOL | 1 = XCmd_Acq used as Level (1 = Acquire, 0 = Release). Default is false. |
| PCmd_Oper | BOOL | Program command to select Operator (Program to Operator). The instruction clears this operand automatically. Default is false. |
| PCmd_Prog | BOOL | Program command to select Program (Operator to Program). The instruction clears this operand automatically. Default is false. |
| PCmd_Lock | BOOL | Program command to lock Program (disallow Operator). The instruction clears this parameter automatically if Cfg_PCmdLockAsLevel = 0. Default is false. |
| PCmd_Unlock | BOOL | Program command to unlock Program (allow Operator to acquire). The instruction clears this operand automatically. Default is false. |
| PCmd_Normal | BOOL | Program command to select Normal (Operator or Program). The instruction clears this operand automatically. Default is false. |
| MCmd_OoS | BOOL | Maintenance command to select Out of Service. The instruction clears this operand automatically. Default is false. |
| MCmd_IS | BOOL | Maintenance command to select In Service. The instruction clears this operand automatically. Default is false. |
| MCmd_Acq | BOOL | Maintenance command to acquire ownership (Operator/Program/External/Override to Maintenance). The instruction clears this operand automatically. Default is false. |
| MCmd_Rel | BOOL | Maintenance command to release ownership (Maintenance to Operator/Program/External/Override). The instruction clears this operand automatically. Default is false. |
| XCmd_Acq | BOOL | External command to acquire ownership (Operator/Program/Override/Maintenance to External). The instruction clears this operand automatically if Cfg_ExtAcqAsLevel = 0. Default is false. |
| XCmd_Rel | BOOL | External command to release ownership if Cfg_ExtAcqAsLevel = 0 (External to Operator/Program/Override/Maintenance). The instruction clears this operand automatically. Default is false. |
| OCmd_Oper | BOOL | Operator command to select Operator (Program to Operator). The instruction clears this operand automatically. Default is false. |
| OCmd_Prog | BOOL | Operator command to select Program (Operator to Program). The instruction clears this operand automatically. Default is false. |
| OCmd_Lock | BOOL | Operator command to lock Operator (disallow Program). The instruction clears this operand automatically. Default is false. |
| OCmd_Unlock | BOOL | Operator command to unlock / release (allow Program to acquire) ownership. The instruction clears this operand automatically. Default is false. |
| OCmd_Normal | BOOL | Operator command to select Normal (Operator or Program). The instruction clears this operand automatically. Default is false. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is true. | — |
| Inp_OwnerCmd | input | read | source-label | not stated | Default is 0. | — |
| Inp_InitializeReq | input | read | source-label | not stated | Default is true. | — |
| Inp_Hand | input | read | source-label | not stated | Default is false. | — |
| Inp_Ovrd | input | read | source-label | not stated | Default is false. | — |
| Inp_ExtInh | input | read | source-label | not stated | Default is true. | — |
| Cfg_HasOper | input | read | source-label | not stated | Default is true. | — |
| Cfg_HasOperLocked | input | read | source-label | not stated | Default is true. | — |
| Cfg_HasProg | input | read | source-label | not stated | Default is true. | — |
| Cfg_HasProgLocked | input | read | source-label | not stated | Default is true. | — |
| Cfg_HasExt | input | read | source-label | not stated | Default is false. | — |
| Cfg_HasMaint | input | read | source-label | not stated | Default is true. | — |
| Cfg_HasMaintOoS | input | read | source-label | not stated | Default is true. | — |
| Cfg_OvrdOverLock | input | read | source-label | not stated | Default is true. | — |
| Cfg_ExtOverLock | input | read | source-label | not stated | Default is false. | — |
| Cfg_ProgPwrUp | input | read | source-label | not stated | Default is false. | — |
| Cfg_ProgNormal | input | read | source-label | not stated | Default is false. | — |
| Cfg_PCmdPriority | input | read | source-label | not stated | Default is false. | — |
| Cfg_PCmdProgAsLevel | input | read | source-label | not stated | Default is false. | — |
| Cfg_PCmdLockAsLevel | input | read | source-label | not stated | Default is false. | — |
| Cfg_ExtAcqAsLevel | input | read | source-label | not stated | Default is false. | — |
| PCmd_Oper | input | read | source-label | not stated | Default is false. | — |
| PCmd_Prog | input | read | source-label | not stated | Default is false. | — |
| PCmd_Lock | input | read | source-label | not stated | Default is false. | — |
| PCmd_Unlock | input | read | source-label | not stated | Default is false. | — |
| PCmd_Normal | input | read | source-label | not stated | Default is false. | — |
| MCmd_OoS | input | read | source-label | not stated | Default is false. | — |
| MCmd_IS | input | read | source-label | not stated | Default is false. | — |
| MCmd_Acq | input | read | source-label | not stated | Default is false. | — |
| MCmd_Rel | input | read | source-label | not stated | Default is false. | — |
| XCmd_Acq | input | read | source-label | not stated | Default is false. | — |
| XCmd_Rel | input | read | source-label | not stated | Default is false. | — |
| OCmd_Oper | input | read | source-label | not stated | Default is false. | — |
| OCmd_Prog | input | read | source-label | not stated | Default is false. | — |
| OCmd_Lock | input | read | source-label | not stated | Default is false. | — |
| OCmd_Unlock | input | read | source-label | not stated | Default is false. | — |
| OCmd_Normal | input | read | source-label | not stated | Default is false. | — |

<a id="table-4"></a>

### P_COMMAND_SOURCE Structure — members (table-4)

Language: shared or unspecified; form: unspecified; instruction: PCMDSRC; structure: P_COMMAND_SOURCE.

| Output Members | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Enable output. This output state always reflects EnableIn input state. |
| Sts_Initialized | BOOL | 1 = Instruction is initialized. Use Inp_InitializeReq to reinitialize. |
| Sts_eSrc | INT | The current command source is shown with status bits: Sts_eSrc.0: Lock, Sts_eSrc.1: Normal, Sts_eSrc.2: Hand, Sts_eSrc.3: Maintenance, Sts_eSrc.4: Override, Sts_eSrc.5: Program, Sts_eSrc.6: Operator, Sts_eSrc.7: Out of Service, Sts_eSrc.8: External. |
| Sts_bSrc | INT | Active selection bitmap (for HMI totem pole with command source request selection) Sts_bSrc.0: Hand, Sts_bSrc.1: Programmed Out of Service (rung false), Sts_bSrc.2: Maintenance Out of Service, Sts_bSrc.3: Maintenance, Sts_bSrc.4: Override, Sts_bSrc.5: External, Sts_bSrc.6: Program locked, Sts_bSrc.7: Program, Sts_bSrc.8: Operator locked, Sts_bSrc.9: Operator. |
| Sts_Hand | BOOL | 1 = Hand is selected (supersedes OoS, Maintenance, Override, External, Program, Operator). |
| Sts_OoS | BOOL | 1 = Out of Service is selected (supersedes Maintenance, Override, External, Program, Operator). |
| Sts_Maint | BOOL | 1 = Maintenance is selected (supersedes Override, External, Program, Operator). |
| Sts_Ovrd | BOOL | 1 = Override is selected (supersedes External, Program, Operator). |
| Sts_Ext | BOOL | 1 = External is selected (supersedes Program, Operator). |
| Sts_Prog | BOOL | 1 = Program is selected. |
| Sts_ProgLocked | BOOL | 1 = Program is selected and Locked. |
| Sts_Oper | BOOL | 1 = Operator is selected. |
| Sts_OperLocked | BOOL | 1 = Operator is selected and Locked. |
| Sts_ProgOperSel | BOOL | Program/Operator selection (latch) state: 1 = Program, 0=Operator. |
| Sts_ProgOperLock | BOOL | Program/Operator lock (latch) state, 1 = Locked, 0=Unlocked. |
| Sts_Normal | BOOL | 1 = Selection equals the Normal (Program or Operator). |
| Sts_ExtReqInh | BOOL | 1 = External request inhibited, cannot get to External from current state. |
| Sts_ProgReqInh | BOOL | 1 = Program request inhibited, cannot get to Program from current state. |
| Sts_MAcqRcvd | BOOL | 1 = Maintenance Acquire command received this scan. |
| MRdy_OoS | BOOL | 1 = Ready for MCmd_OoS, enable HMI button. |
| MRdy_IS | BOOL | 1 = Ready for MCmd_IS, enable HMI button. |
| MRdy_Acq | BOOL | 1 = Ready for MCmd_Acq, enable HMI button. |
| MRdy_Rel | BOOL | 1 = Ready for MCmd_Rel, enable HMI button. |
| XRdy_Acq | BOOL | 1 = Ready for XCmd_Acq, enable HMI button. |
| XRdy_Rel | BOOL | 1 = Ready for XCmd_Rel, enable HMI button. |
| ORdy_Oper | BOOL | 1 = Ready for OCmd_Oper, enable HMI button. |
| ORdy_Prog | BOOL | 1 = Ready for OCmd_Prog, enable HMI button. |
| ORdy_Lock | BOOL | 1 = Ready for OCmd_Lock, enable HMI button. |
| ORdy_Unlock | BOOL | 1 = Ready for OCmd_Unlock, enable HMI button. |
| ORdy_Normal | BOOL | 1 = Ready for OCmd_Normal, enable HMI button. |
| Out_OwnerSts | DINT | Status of command source, owner command handshake and ready status: 0 = None, .10 = Operator Lock, .11 = Operator Unlock, .12 = Program Lock, .13 = Program Unlock, .14 = Acquire Maintenance, .15 = Release Maintenance, .16 = Acquire External, .17 = Release External, .18 = Has Maintenance, .19 = External Override Lock, .20 = Has External, .21 = Has Operator, .22 = Has Operator Locked, .23 = Has Program, .24 = Has Program Locked, .29 = Echo, .30 = Not Ready |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| Sts_Initialized | output | write | source-label | not stated | — | — |
| Sts_eSrc | output | write | source-label | not stated | — | — |
| Sts_bSrc | output | write | source-label | not stated | — | — |
| Sts_Hand | output | write | source-label | not stated | — | — |
| Sts_OoS | output | write | source-label | not stated | — | — |
| Sts_Maint | output | write | source-label | not stated | — | — |
| Sts_Ovrd | output | write | source-label | not stated | — | — |
| Sts_Ext | output | write | source-label | not stated | — | — |
| Sts_Prog | output | write | source-label | not stated | — | — |
| Sts_ProgLocked | output | write | source-label | not stated | — | — |
| Sts_Oper | output | write | source-label | not stated | — | — |
| Sts_OperLocked | output | write | source-label | not stated | — | — |
| Sts_ProgOperSel | output | write | source-label | not stated | — | — |
| Sts_ProgOperLock | output | write | source-label | not stated | — | — |
| Sts_Normal | output | write | source-label | not stated | — | — |
| Sts_ExtReqInh | output | write | source-label | not stated | — | — |
| Sts_ProgReqInh | output | write | source-label | not stated | — | — |
| Sts_MAcqRcvd | output | write | source-label | not stated | — | — |
| MRdy_OoS | output | write | source-label | not stated | — | — |
| MRdy_IS | output | write | source-label | not stated | — | — |
| MRdy_Acq | output | write | source-label | not stated | — | — |
| MRdy_Rel | output | write | source-label | not stated | — | — |
| XRdy_Acq | output | write | source-label | not stated | — | — |
| XRdy_Rel | output | write | source-label | not stated | — | — |
| ORdy_Oper | output | write | source-label | not stated | — | — |
| ORdy_Prog | output | write | source-label | not stated | — | — |
| ORdy_Lock | output | write | source-label | not stated | — | — |
| ORdy_Unlock | output | write | source-label | not stated | — | — |
| ORdy_Normal | output | write | source-label | not stated | — | — |
| Out_OwnerSts | output | write | source-label | not stated | — | — |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixing numeric data types within an instruction. See Data Conversions.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `368267.htm` — SHA-256 `6b6061f8c1bdab4be9d6ccfc1f11e6facf5abb0d86eba65b715835c3f521c909`
  - Instruction Set → PlantPAx instructions → Process Command Source (PCMDSRC)
- `374763.htm` — SHA-256 `d0e387a13e5aa42331249e90757201356a5d8cf1e6706e2ddeda8149fc153df0`
  - Instruction Set → PlantPAx instructions → Process Command Source (PCMDSRC)
- `374764.htm` — SHA-256 `d0e387a13e5aa42331249e90757201356a5d8cf1e6706e2ddeda8149fc153df0`
  - Instruction Set → PlantPAx instructions → Process Command Source (PCMDSRC)
