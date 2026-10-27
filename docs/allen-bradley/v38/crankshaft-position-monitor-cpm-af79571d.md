# Crankshaft Position Monitor (CPM)

Logix Designer v38 · instruction

The Crankshaft Position Monitor instruction is used to determine the slide position of the press by monitoring the Brake (BCAM), Dynamic (DCAM), and Takeover (TCAM) cams and representing the position as Top, Down, or Up by using the Slide Zone output.

This instruction applies to the Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, GuardLogix 5580, and ControlLogix 5590 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | unavailable | Structured Text; This instruction is not available in structured text. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1, table-2, table-3 |  |
| FBD | unspecified |  |  |
| ST | instruction |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Operands — operands (table-1)

Language: shared or unspecified; form: unspecified; instruction: CPM.

| Operand | Data Type | Description |
| --- | --- | --- |
| CPM | CB_CRANKSHAFT_POSITION_MONITOR | This parameter is a backing tag that maintains important execution information for each usage of this instruction. ATTENTION: To avoid unexpected operation do not reuse this backing tag and its members. Do not write to any of the tag members anywhere else in the program. |
| Cam Profile | BOOL | This parameter determines the cam profile used to generate the Slide Zone values. A (0) - See CPM – Cam Profiles and CPM – Normal Operation with Cam Profile A below. B (1) - See CPM – Cam Profiles and CPM – Normal Operation with Cam Profile B below. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| CPM | unknown | unknown | unknown | not stated | — | — |
| Cam Profile | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### Operands — operands (table-2)

Language: shared or unspecified; form: unspecified; instruction: CPM.

| Operand | Data Type | Description | Description |
| --- | --- | --- | --- |
| Enable | BOOL | This signal is used to enable the Crankshaft Position Monitor (CPM) instruction. ON (1): The instruction outputs are enabled. OFF (0): The instruction outputs are disabled. | This signal is used to enable the Crankshaft Position Monitor (CPM) instruction. ON (1): The instruction outputs are enabled. OFF (0): The instruction outputs are disabled. |
| Brake Cam (BCAM) | BOOL | This input is sourced by the cam monitoring device (hard cam) or application logic (soft cam). | This input is sourced by the cam monitoring device (hard cam) or application logic (soft cam). |
| Brake Cam (BCAM) | BOOL | Cam Profile A | This input specifies the overrun point and the Top zone when dynamic stopping is disabled. OFF (0) -&gt; ON (1): While the press is running and dynamic stopping is disabled, this transition signals the end of the Up zone and the start of the Top zone. ON (1) -&gt; OFF (0): While the press is stopping, this transition causes the Camshaft Monitor instruction to generate a brake fault. |
| Brake Cam (BCAM) | BOOL | Cam Profile B | This input specifies the overrun point and the zone where immediate braking of the press is allowed. OFF (0) - No effect. OFF (0) -&gt; ON (1): When detected while the press is stopping, this transition causes the Camshaft Monitor (CSM) instruction to generate a brake fault. While the press is running, this transition signals the end of the Top zone and start of the Down zone. ON (1) -&gt; OFF (0): While the press is running, this transition must occur after the OFF (0) to ON (1) transition of the Takeover cam (TCAM). |
| Takeover Cam (TCAM) | BOOL | This input is sourced by the cam monitoring device (hard cam) or application logic (soft cam). | This input is sourced by the cam monitoring device (hard cam) or application logic (soft cam). |
| Takeover Cam (TCAM) | BOOL | Cam Profile A | This input is used to indicate the start of the Up zone. OFF (0) -&gt; ON (1): This transition signals the start of the end of the Down zone and the start of the Up zone. ON (1) -&gt; OFF (0: When dynamic stopping is enabled, this transition has no effect unless the dynamic stop signal has yet to occur. When this happens, this transition signals the end of the Up zone and start of the Top zone. |
| Takeover Cam (TCAM) | BOOL | Cam Profile B | This input is used to indicate the start of the Up zone. OFF (0): The press is considered to be in the Down zone when the Brake cam (BCAM) is ON (1). OFF (0) -&gt; ON (1): This transition signals the start of the Up zone and the end of the Down zone and must occur before the ON (1) to OFF (0) transition of the BCAM. ON (1) -&gt; OFF (0): When dynamic stopping is not enabled, this transition signals the end of the upstroke and the start of the Top zone. When dynamic stopping is enabled, this transition has no effect unless the dynamic stop signal has yet to occur. In this case, the dynamic stopping enable behavior is performed. |
| Dynamic Cam (DCAM) | BOOL | This input is used to generate an early top signal for fast-running presses. This input is sourced by a cam monitoring device (hard cam) or application logic (soft cam). This parameter is not safety-related. | This input is used to generate an early top signal for fast-running presses. This input is sourced by a cam monitoring device (hard cam) or application logic (soft cam). This parameter is not safety-related. |
| Dynamic Cam (DCAM) | BOOL | Cam Profile A | When dynamic stopping is not required, this input should be sourced by the inverse of the Brake Cam (BCAM). OFF (0) -&gt; ON (1): Dynamic stopping is enabled when this transition occurs at or after the ON (1) to OFF (0) transition of the BCAM. ON (1) -&gt; OFF (0): This transition signals the end of upstroke and the start of the Top zone when it occurs before the OFF (0) to ON (1) transition of the Takeover cam (TCAM). |
| Dynamic Cam (DCAM) | BOOL | Cam Profile B | When dynamic stopping is not required, this input should be sourced by the Takeover Cam (TCAM). OFF (0) -&gt; ON (1): Dynamic stopping is enabled when this transition occurs at or after the OFF (0) to ON (1) transition of the TCAM. ON (1) -&gt; OFF (0): This transition signals the end of Up zone and the start of the Top zone when it occurs at or before the ON (1) to OFF (0) transition of the TCAM. |
| Input Status | BOOL | This input represents the combined status of the cam monitoring functions in addition to the I/O module status. ON: Inputs are valid. The Slide Zone status bit is set to 1. OFF: Inputs are invalid. All outputs are set to their de-energized or OFF (0) state. The Slide Zone status bit is set to 0. | This input represents the combined status of the cam monitoring functions in addition to the I/O module status. ON: Inputs are valid. The Slide Zone status bit is set to 1. OFF: Inputs are invalid. All outputs are set to their de-energized or OFF (0) state. The Slide Zone status bit is set to 0. |
| Reverse | BOOL | Reversing the press should only be performed during set up mode by using the Clutch Brake Inch Mode (CBIM) instruction. Reversing the press is only permitted to move the slide from the Down zone to the Top zone where the Clutch Brake Inch Mode (CBIM) instruction automatically stops the press. A fault is generated when reverse movement is continued into the Up zone. OFF (0): Reverse operation is disabled. ON (1): When the slide is in the Down zone, this instruction lets the press move toward the Top zone. A fault is generated if this input is ON (1) when the slide is in the Up zone. | Reversing the press should only be performed during set up mode by using the Clutch Brake Inch Mode (CBIM) instruction. Reversing the press is only permitted to move the slide from the Down zone to the Top zone where the Clutch Brake Inch Mode (CBIM) instruction automatically stops the press. A fault is generated when reverse movement is continued into the Up zone. OFF (0): Reverse operation is disabled. ON (1): When the slide is in the Down zone, this instruction lets the press move toward the Top zone. A fault is generated if this input is ON (1) when the slide is in the Up zone. |
| Press Motion Status | BOOL | This input represents the motion status of the press and is sourced by Output 1 of the Main Valve Control (MVC) instruction or other valve control application logic. OFF (0): The press has stopped or a stop request has been issued. ON (1): The press is running or a start request has been issued. Important: When the press has been requested to stop at Top, overrun monitoring is enabled when the slide transitions from the Up to the Top zone. An overrun fault occurs when the slide continues to move into the Down zone. | This input represents the motion status of the press and is sourced by Output 1 of the Main Valve Control (MVC) instruction or other valve control application logic. OFF (0): The press has stopped or a stop request has been issued. ON (1): The press is running or a start request has been issued. Important: When the press has been requested to stop at Top, overrun monitoring is enabled when the slide transitions from the Up to the Top zone. An overrun fault occurs when the slide continues to move into the Down zone. |
| Reset(1) | BOOL | This input clears the instruction faults provided the fault condition is not present. OFF (0) -&gt; ON (1): The Fault Present and Fault Code outputs are reset. | This input clears the instruction faults provided the fault condition is not present. OFF (0) -&gt; ON (1): The Fault Present and Fault Code outputs are reset. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Enable | unknown | unknown | unknown | not stated | — | — |
| Brake Cam (BCAM) | unknown | unknown | unknown | not stated | — | — |
| Takeover Cam (TCAM) | unknown | unknown | unknown | not stated | — | — |
| Dynamic Cam (DCAM) | unknown | unknown | unknown | not stated | — | — |
| Input Status | unknown | unknown | unknown | not stated | — | — |
| Reverse | unknown | unknown | unknown | not stated | — | — |
| Press Motion Status | unknown | unknown | unknown | not stated | — | — |
| Reset(1) | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### Operands — operands (table-3)

Language: shared or unspecified; form: unspecified; instruction: CPM.

| Operand | Data Type | Description | Description | Description | Description | Description |
| --- | --- | --- | --- | --- | --- | --- |
| Slide Zone | DINT | This output represents the position of the slide and the position information status. This output is used to source the Slide Zone input of the Clutch Brake Inch Mode (CBIM), Clutch Brake Single Stroke Mode (CBSSM), Clutch Brake Continuous Mode (CBCM), and Camshaft Monitor (CSM) instructions. This is a bit-mapped value where: Bit 0: Status OFF (0) - The Slide Zone information is invalid. Prevents the energizing of Output 1 on an initial start or immediately de-energized Output 1. ON (1) - Slide Zone information is valid. Bits 1 and 2: Slide Zone The following table lists how Bits 0 through 2 are used to represent the valid slide zones. | This output represents the position of the slide and the position information status. This output is used to source the Slide Zone input of the Clutch Brake Inch Mode (CBIM), Clutch Brake Single Stroke Mode (CBSSM), Clutch Brake Continuous Mode (CBCM), and Camshaft Monitor (CSM) instructions. This is a bit-mapped value where: Bit 0: Status OFF (0) - The Slide Zone information is invalid. Prevents the energizing of Output 1 on an initial start or immediately de-energized Output 1. ON (1) - Slide Zone information is valid. Bits 1 and 2: Slide Zone The following table lists how Bits 0 through 2 are used to represent the valid slide zones. | This output represents the position of the slide and the position information status. This output is used to source the Slide Zone input of the Clutch Brake Inch Mode (CBIM), Clutch Brake Single Stroke Mode (CBSSM), Clutch Brake Continuous Mode (CBCM), and Camshaft Monitor (CSM) instructions. This is a bit-mapped value where: Bit 0: Status OFF (0) - The Slide Zone information is invalid. Prevents the energizing of Output 1 on an initial start or immediately de-energized Output 1. ON (1) - Slide Zone information is valid. Bits 1 and 2: Slide Zone The following table lists how Bits 0 through 2 are used to represent the valid slide zones. | This output represents the position of the slide and the position information status. This output is used to source the Slide Zone input of the Clutch Brake Inch Mode (CBIM), Clutch Brake Single Stroke Mode (CBSSM), Clutch Brake Continuous Mode (CBCM), and Camshaft Monitor (CSM) instructions. This is a bit-mapped value where: Bit 0: Status OFF (0) - The Slide Zone information is invalid. Prevents the energizing of Output 1 on an initial start or immediately de-energized Output 1. ON (1) - Slide Zone information is valid. Bits 1 and 2: Slide Zone The following table lists how Bits 0 through 2 are used to represent the valid slide zones. | This output represents the position of the slide and the position information status. This output is used to source the Slide Zone input of the Clutch Brake Inch Mode (CBIM), Clutch Brake Single Stroke Mode (CBSSM), Clutch Brake Continuous Mode (CBCM), and Camshaft Monitor (CSM) instructions. This is a bit-mapped value where: Bit 0: Status OFF (0) - The Slide Zone information is invalid. Prevents the energizing of Output 1 on an initial start or immediately de-energized Output 1. ON (1) - Slide Zone information is valid. Bits 1 and 2: Slide Zone The following table lists how Bits 0 through 2 are used to represent the valid slide zones. |
| Slide Zone | DINT | Bit 2 | Bit 1 | Bit 0 | Slide Zone | Decimal Value |
| Slide Zone | DINT | 0 | 0 | 1 | Down | 1 |
| Slide Zone | DINT | 0 | 1 | 1 | Up | 3 |
| Slide Zone | DINT | 1 | 0 | 1 | Top | 5 |
| Slide Zone | DINT | Bits 3 through 31: Unused; Set to 0. | Bits 3 through 31: Unused; Set to 0. | Bits 3 through 31: Unused; Set to 0. | Bits 3 through 31: Unused; Set to 0. | Bits 3 through 31: Unused; Set to 0. |
| Top Zone (TZ) | BOOL | This information bit indicates when the slide is in the Top zone. | This information bit indicates when the slide is in the Top zone. | This information bit indicates when the slide is in the Top zone. | This information bit indicates when the slide is in the Top zone. | This information bit indicates when the slide is in the Top zone. |
| Down Zone (DZ) | BOOL | This information bit indicates when the slide is in the Down zone. | This information bit indicates when the slide is in the Down zone. | This information bit indicates when the slide is in the Down zone. | This information bit indicates when the slide is in the Down zone. | This information bit indicates when the slide is in the Down zone. |
| Up Zone (UZ) | BOOL | This information bit indicates when the slide is in the Up zone. | This information bit indicates when the slide is in the Up zone. | This information bit indicates when the slide is in the Up zone. | This information bit indicates when the slide is in the Up zone. | This information bit indicates when the slide is in the Up zone. |
| Diagnostic Code | DINT | This output indicates the diagnostic status of the instruction. See the CPM – Diagnostic Codes below for a list of diagnostic codes. This parameter is not safety-related. | This output indicates the diagnostic status of the instruction. See the CPM – Diagnostic Codes below for a list of diagnostic codes. This parameter is not safety-related. | This output indicates the diagnostic status of the instruction. See the CPM – Diagnostic Codes below for a list of diagnostic codes. This parameter is not safety-related. | This output indicates the diagnostic status of the instruction. See the CPM – Diagnostic Codes below for a list of diagnostic codes. This parameter is not safety-related. | This output indicates the diagnostic status of the instruction. See the CPM – Diagnostic Codes below for a list of diagnostic codes. This parameter is not safety-related. |
| Fault Code | DINT | This output indicates the type of fault that occurred. See the CPM – Fault Codes below for a list of fault codes. This parameter is not safety-related. | This output indicates the type of fault that occurred. See the CPM – Fault Codes below for a list of fault codes. This parameter is not safety-related. | This output indicates the type of fault that occurred. See the CPM – Fault Codes below for a list of fault codes. This parameter is not safety-related. | This output indicates the type of fault that occurred. See the CPM – Fault Codes below for a list of fault codes. This parameter is not safety-related. | This output indicates the type of fault that occurred. See the CPM – Fault Codes below for a list of fault codes. This parameter is not safety-related. |
| Fault Present (FP) | BOOL | ON (1): A fault is present in the instruction. OFF (0): The instruction is operating normally. | ON (1): A fault is present in the instruction. OFF (0): The instruction is operating normally. | ON (1): A fault is present in the instruction. OFF (0): The instruction is operating normally. | ON (1): A fault is present in the instruction. OFF (0): The instruction is operating normally. | ON (1): A fault is present in the instruction. OFF (0): The instruction is operating normally. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Slide Zone | unknown | unknown | unknown | not stated | — | — |
| Top Zone (TZ) | unknown | unknown | unknown | not stated | — | — |
| Down Zone (DZ) | unknown | unknown | unknown | not stated | — | — |
| Up Zone (UZ) | unknown | unknown | unknown | not stated | — | — |
| Diagnostic Code | unknown | unknown | unknown | not stated | — | — |
| Fault Code | unknown | unknown | unknown | not stated | — | — |
| Fault Present (FP) | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: The following table provides the parameters used to configure the instruction. These parameters cannot be changed at runtime.
- Shared / unspecified: The following table explains the instruction inputs. The inputs may be field device signals from input devices or derived from user logic.
- Shared / unspecified: (1) ISO 13849-1 stipulates instruction reset functions must occur on falling edge signals. To comply with ISO 13849-1 requirements, add this logic immediately before this instruction. Rename the “Reset_Signal” tag in this example to your reset signal tagname. Then use the OSF instruction Output Bit tag as the instruction’s reset source.
- Shared / unspecified: The following table explains the instruction outputs. The outputs may be field device signals or derived from user logic.
- Shared / unspecified: This instruction supports two cam profiles, A or B, selected by using the Cam Profile configurable parameter. The main difference between Cam Profiles A and B is the configuration of the Brake Cam (BCAM). In profile A, the BCAM is configured to represent the Top zone and in profile B, it is configured to represent the Down zone. The Takeover Cam (TCAM) in both profiles is configured to represent the Up zone.
- Shared / unspecified: These profile diagrams illustrate the relationships of the cams when the Dynamic Cam (DCAM) is enabled.
- Shared / unspecified: When enabled, the DCAM is configured the same way, with the ON (1) to OFF (0) transition during the Up zone generating the early Top zone. Depending upon the speed of the press, this transition can be configured to occur anytime during the Up zone. However, when the DCAM is disabled, it must be configured as follows:
- Shared / unspecified: Profile A – The DCAM must be sourced by the inverse of the BCAM input source.
- Shared / unspecified: Profile B – The DCAM must be sourced by the TCAM input source.
- Shared / unspecified: The following example describes normal operation when Cam Profile A is selected and the press is moving in the forward direction. The press starts with the slide at Top with the Takeover cam input (TCAM) OFF (0) and the Brake cam input (BCAM) ON (1) at (A) The Slide Zone is set to Top. As the press moves, the BCAM input transitions from ON (1) to OFF (0) at (B) and the Slide Zone changes from Top to Down. As the press continues moving, the TCAM input transitions from OFF (0) to ON (1) at (C) and the Slide Zone changes from Down to Up. Further press movement causes the Slide Zone output to change from Up to Top at different points depending on the Dynamic cam input (DCAM) configuration.
- Shared / unspecified: When the DCAM is enabled, the Slide Zone changes from Up to Top when the DCAM input transitions from ON (1) to OFF (0) while the TCAM input is ON (1) at (D). When the DCAM is disabled, the Slide Zone changes from Up to Top when the BCAM input transitions from OFF (0) to ON (1) at (D).
- Shared / unspecified: The following example describes normal operation when Cam Profile B is selected and the press is moving in the forward direction. The press starts with slide at Top with Takeover cam input (TCAM) and Brake cam input (BCAM) OFF (0) at (A) and Slide Zone set to Top. As the press moves, the BCAM input transitions from OFF (0) to ON (1) at (B) and the Slide Zone changes from Top to Down. As the press continues moving, the TCAM input transitions from OFF (0) to ON (1) at (C) and Slide Zone changes from Down to Up. Further press movement causes the Slide Zone output to change from Up to Top at different points depending on the Dynamic cam input (DCAM) configuration.
- Shared / unspecified: When the DCAM is enabled, the Slide Zone output changes from Up to Top when the DCAM input transitions from ON (1) to OFF (0) while the TCAM input is ON (1) and the BCAM input is OFF (0) at (D). When the DCAM is disabled, the Slide Zone output changes from Up to Top when the TCAM input transitions ON (1) to OFF (0) at (D).
- Shared / unspecified: When the instruction is executed on a false rung, all instruction outputs are de-energized.
- Shared / unspecified: The fault codes are listed in hexadecimal format followed by decimal format.
- Shared / unspecified: The diagnostic codes are listed in hexadecimal format followed by decimal format

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/metalforms/crankshaft-position-monitor--cpm-.html` — SHA-256 `6e664f92c6d34572e7d51f0e2eb8240c28d172d3e08e1042f3a6be2e6db3f48d`
  - Instruction Set → metalforms → Crankshaft Position Monitor (CPM)
