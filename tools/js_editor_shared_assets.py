"""Canonical editor behavior shared by desktop, mobile and native packages."""
# SPDX-License-Identifier: MPL-2.0
from pathlib import Path
import hashlib
import json
import re
from sfc_js_assets import assets as sfc_assets, SCRIPTS as SFC_SCRIPTS
from p2_library_groups import split_library, GROUPS, library_dependencies
from block_help import assets as help_assets

ROOT = Path(__file__).resolve().parents[1]
SCRIPTS = (*SFC_SCRIPTS, 'library-visibility.js', 'board-project-readback.js', 'target-blocks.js', 'p2-install-link.js', 'category-navigation.js', 'block-help-index.js', 'block-help.js')


def assets():
    result = sfc_assets()
    result.update(help_assets())
    result['licenses/Apache-2.0.txt'] = (ROOT / 'licenses/Apache-2.0.txt').read_bytes()
    result['library-visibility.js'] = (ROOT / 'web/js-editor/library-visibility.js').read_bytes()
    result['board-project-readback.js'] = (ROOT / 'web/js-editor/board-project-readback.js').read_bytes()
    result['target-blocks.js'] = (ROOT / 'web/js-editor/target-blocks.js').read_bytes()
    result['p2-install-link.js'] = (ROOT / 'web/js-editor/p2-install-link.js').read_bytes()
    result['category-navigation.js'] = (ROOT / 'web/js-editor/category-navigation.js').read_bytes()
    return result


def scripts():
    return '\n'.join('<script src="' + name + '"></script>' for name in SCRIPTS) + '\n'


def target_assets(profile):
    """Refresh owned target libraries after verifying the frozen engine archive."""
    if profile != 'propeller2':
        return {}
    source = 'boards/propeller2/integration/P2_Hardware.ubl'
    bundle = 'Libraries/Targets/Propeller 2 Project.ubl'
    canonical = (ROOT / source).read_bytes()
    groups, owners = split_library(canonical)
    raw = b'\n'.join(groups.values())
    receipt = {'schema': 1, 'source_path': source, 'bundle': bundle,
               'sha256': hashlib.sha256(raw).hexdigest(), 'bytes': len(raw),
               'required_extension_revision': 8,
               'function_names': re.findall(r'^to\s+(\w+)', raw.decode('utf-8'), re.M),
               'modules': [name for name, _ in GROUPS], 'selector_libraries': owners,
               'library_dependencies': library_dependencies(groups),
               'canonical_source_sha256': hashlib.sha256(canonical).hexdigest(),
               'legacy_module': 'P2 Hardware', 'library_version': '0.12',
               'physical_hardware_scope': 'See boards/propeller2/hardware.json; blocks alone do not establish hardware acceptance.'}
    optional = {'Libraries/P2/' + path.name: path.read_bytes()
                for path in sorted((ROOT/'boards/propeller2/integration/libraries').glob('*.ubl'))}
    examples = {'Examples/P2/' + path.name: path.read_bytes()
                for path in sorted((ROOT/'boards/propeller2/integration/examples').glob('*.ubp'))}
    sensor_source=ROOT/'libraries/sensors/BME680.ubl'
    shared_sensors={'Libraries/Sensing/Gas (BME680).ubl':sensor_source.read_bytes()} if sensor_source.exists() else {}
    inertial=ROOT/'libraries/sensors/Inertial.ubl'
    if inertial.exists(): shared_sensors['Libraries/Sensing/Inertial.ubl']=inertial.read_bytes()
    nmea=ROOT/'libraries/sensors/NMEA.ubl'
    if nmea.exists(): shared_sensors['Libraries/WorkInProgress/GPS-NEO7M.ubl']=nmea.read_bytes()
    wav=ROOT/'libraries/audio/WAV PCM.ubl'
    if wav.exists(): shared_sensors['Libraries/Sound/WAV PCM.ubl']=wav.read_bytes()
    optional_receipt={'schema':1,'status':'candidate firmware; not in the reviewed revision-8 installer',
                      'required_extension_revision':9,'installer_extension_revision':8,
                      'automatic':False,'physical_tested':False,'libraries':list(optional),
                      'modules':[Path(name).stem for name in optional],
                      'examples':list(examples),'implementation':'docs/PROPELLER2_PERIPHERALS.md'}
    return {**groups, **optional, **examples, **shared_sensors,
            'optional-peripherals.json':(json.dumps(optional_receipt,indent=2)+'\n').encode(),bundle: raw,
            'target-library-source.json': (json.dumps(receipt, indent=2)+'\n').encode()}
