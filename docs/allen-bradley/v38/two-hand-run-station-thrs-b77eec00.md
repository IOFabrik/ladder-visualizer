# Two Hand Run Station (THRS)

Logix Designer v38 · instruction

Use the Two Hand Run Station (THRS) instruction to provide a method to incorporate two diverse input buttons used as a single operation start button into a software programmable environment.

This instruction applies to the Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, GuardLogix 5580, and ControlLogix 5590 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | unavailable | Structured Text; This instruction is not available in structured text. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1, table-2 |  |
| FBD | unspecified |  |  |
| ST | instruction |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Operands — operands (table-1)

Language: shared or unspecified; form: unspecified; instruction: THRS.

| Operand | Data Type | Description | Values |
| --- | --- | --- | --- |
| THRS | TWO_HAND_RUN_STATION | This parameter is a backing tag that maintains important execution information for each usage of this instruction. For examples of incorrect backing tag usages, see Backing tag usages that can cause unexpected operation. | — |
| Active Pin Type | BOOL | The Active Pin type determines whether or not the input and outputs specific to the Active Pin are processed. ENABLED or DISABLED | Enabled = 1 or Disabled = 0 |
| Active Pin | BOOL | Active Pin for run station Active Pin Enabled - When set, the Buttons Pressed output can enter the Active state. When clear, the Buttons Pressed output remains off. Active Pin Disabled - Visible, but not used. | Initial = 0 Set = 1 |
| Right Button Normally Open | BOOL | Right Button N.O. Contact Input | Safe = 0 Active = 1 |
| Right Button Normally Closed | BOOL | Right Button N.C. Contact Input | Safe = 1 Active = 0 |
| Left Button Normally Open | BOOL | Left Button N.O. Contact Input | Safe = 0 Active = 1 |
| Left Button Normally Closed | BOOL | Left Button N.C. Contact Input | Safe = 1 Active = 0 |
| Fault Reset | BOOL | Fault Reset Input Active Pin Enabled - When transitioned from off to on, and the fault cause has been cleared, the Right Button Fault, Left Button Fault and Station Active Fault outputs are cleared. Active Pin Disabled - When transitioned from off to on, and the fault cause has been cleared, the Right Button Fault and Left Button Fault outputs are cleared. | Initial = 0 Reset =1 |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| THRS | unknown | unknown | unknown | not stated | — | — |
| Active Pin Type | unknown | unknown | unknown | not stated | — | — |
| Active Pin | unknown | unknown | unknown | not stated | — | — |
| Right Button Normally Open | unknown | unknown | unknown | not stated | — | — |
| Right Button Normally Closed | unknown | unknown | unknown | not stated | — | — |
| Left Button Normally Open | unknown | unknown | unknown | not stated | — | — |
| Left Button Normally Closed | unknown | unknown | unknown | not stated | — | — |
| Fault Reset | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### Operands — operands (table-2)

Language: shared or unspecified; form: unspecified; instruction: THRS.

| Operand | Data Type | Description | Values |
| --- | --- | --- | --- |
| Buttons Pressed | BOOL | Output is enabled when the run station buttons are pressed and no faults are present. | Safe = 0 Active = 1 |
| Station Active | BOOL | Output is enabled when the run station is active. Active Pin Enabled - Set indicates that the station is active. Cleared indicates that the station is inactive. Active Pin Disabled - Visible, but not used, always zero. | Initial = 0 Active = 1 |
| Button Tiedown | BOOL | Indicates that both buttons were not pressed within 500 ms of each other. Cleared when both buttons are released. | Initial = 0 Active = 1 |
| Cycle Buttons | BOOL | Set when the Button Tiedown indicator is set. Cleared when the Button Tiedown indicator is cleared. | Initial = 0 Active = 1 |
| Station Active Fault | BOOL | Active Pin Enabled - Fault is set when the station is inactive. Active Pin Disabled - Visible, but not used, always zero. | Initial = 0 Active = 1 |
| Right Button Fault | BOOL | There is a right button fault. Set when the Right Button Normally Closed and the Right Button Normally Open inputs are not both energized or not both de-energized within 250 ms. | Initial = 0 Active = 1 |
| Left Button Fault | BOOL | There is a left button fault. Set when the Left Button Normally Closed and the Left Button Normally Open inputs are not both energized or not both de-energized within 250 ms. | Initial = 0 Active = 1 |
| Fault Present | BOOL | One or more of the faults are present. Active Pin Enabled - Set when the Station Active Fault, Right Button Fault or Left Button Fault outputs are set. Cleared when the Station Active Fault, Right Button Fault and Left Button Fault outputs are cleared. Active Pin Disabled - Set when the Station Right Button Fault or Left Button Fault outputs are set. Cleared when the Right Button Fault and Left Button Fault outputs are cleared. | Initial = 0 Active = 1 |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Buttons Pressed | unknown | unknown | unknown | not stated | — | — |
| Station Active | unknown | unknown | unknown | not stated | — | — |
| Button Tiedown | unknown | unknown | unknown | not stated | — | — |
| Cycle Buttons | unknown | unknown | unknown | not stated | — | — |
| Station Active Fault | unknown | unknown | unknown | not stated | — | — |
| Right Button Fault | unknown | unknown | unknown | not stated | — | — |
| Left Button Fault | unknown | unknown | unknown | not stated | — | — |
| Fault Present | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: Backing tag members are written to.
- Shared / unspecified: Backing tags are shared by multiple instruction invocations.
- Shared / unspecified: Backing tag members are passed as parameters to an instruction controlled by the same backing tag.
- Shared / unspecified: The backing tag .EnableIn member is referenced anywhere in the program. .EnableIn is a parameter that represents rung state into an instruction and is only intended for internal use.
- Shared / unspecified: For examples of these incorrect backing tag usages, seeBacking tag usages that can cause unexpected operation.
- Shared / unspecified: The following table explains instruction inputs.
- Shared / unspecified: The following table provides the outputs to the instruction. In many applications, the output tags may represent the state of actual field devices. They may also be internal tags used to represent machine state information for use with other instructions.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/safety/two-hand-run-station--thrs-.html` — SHA-256 `4c5b3e86d40d882baa42334a16a4358e8927d264e07486c41df216c35a41d31a`
  - Instruction Set → safety → Two Hand Run Station (THRS)
