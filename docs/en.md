# Computherm

Control your Computherm B Series Wi-Fi thermostats (B300, B300RF, B400RF) from Gladys, through the Computherm cloud.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Computherm** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Open the **Configuration** tab and enter the e-mail and password of your Computherm B Series app account, then save. Use **Test the account** to check the connection. The integration only uses the cloud: the thermostats must be online in the Computherm app. Your password is stored as a secret and never logged.

## Usage

Run a scan: each thermostat of the account appears with its temperature, its target temperature (you can change it) and a read-only heating state. Values are refreshed once a minute. Changing the target temperature switches the thermostat to manual mode.

## Scenes and dashboards

- **Triggers**: _Heating switched_ (the thermostat started or stopped heating) and _Thermostat offline_.
- **Actions**: _Set the target temperature_, _Set the thermostat mode_ (off, manual, schedule) and _Refresh the thermostats_.
- **Widget**: _Thermostats_ shows the temperature, target and heating of every thermostat, with a refresh button.

Note: values come from the cloud REST API and are not pushed in real time.
