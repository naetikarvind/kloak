#!/usr/bin/env python3
"""
Generate KloakMobile.xcodeproj with:
- Kloak (iOS App: Sources/Shared + Sources/App)
- KloakAutoFill (iOS Credential Provider Extension: Sources/Shared + AutoFillExtension)
- KloakTests (XCTest unit test bundle)
"""

import glob
import hashlib
import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

def uid(seed: str) -> str:
    return hashlib.md5(("ios_" + seed).encode()).hexdigest()[:24].upper()

shared_swift = sorted(glob.glob(os.path.join(BASE_DIR, "Sources/Shared/*.swift")))
app_swift = sorted(glob.glob(os.path.join(BASE_DIR, "Sources/App/*.swift")))
ext_swift = sorted(glob.glob(os.path.join(BASE_DIR, "AutoFillExtension/*.swift")))
test_swift = sorted(glob.glob(os.path.join(BASE_DIR, "Tests/*.swift")))

to_rel = lambda files: [os.path.relpath(f, BASE_DIR).replace("\\", "/") for f in files]

shared_rel = to_rel(shared_swift)
app_rel = shared_rel + to_rel(app_swift)
ext_rel = shared_rel + to_rel(ext_swift)
test_rel = to_rel(test_swift)

file_refs = {}
for p in sorted(set(app_rel + ext_rel + test_rel)):
    file_refs[p] = (uid("fref_" + p), os.path.basename(p), "sourcecode.swift")

plist_paths = ["Resources/Info.plist", "AutoFillExtension/Info.plist", "Kloak.entitlements", "KloakAutoFill.entitlements"]
for p in plist_paths:
    ftype = "text.plist.xml" if p.endswith(".plist") else "text.plist.entitlements"
    file_refs[p] = (uid("fref_" + p), os.path.basename(p), ftype)

app_build_files = {p: uid("bf_app_" + p) for p in app_rel}
ext_build_files = {p: uid("bf_ext_" + p) for p in ext_rel}
test_build_files = {p: uid("bf_test_" + p) for p in test_rel}

proj_id = uid("project")
main_group_id = uid("main_group")
products_group_id = uid("products_group")

app_target_id = uid("target_app")
ext_target_id = uid("target_ext")
test_target_id = uid("target_tests")

app_prod_id = uid("prod_app")
ext_prod_id = uid("prod_ext")
test_prod_id = uid("prod_tests")

app_src_phase = uid("phase_src_app")
app_fw_phase = uid("phase_fw_app")
app_res_phase = uid("phase_res_app")
app_embed_ext_phase = uid("phase_embed_ext")

ext_src_phase = uid("phase_src_ext")
ext_fw_phase = uid("phase_fw_ext")
ext_res_phase = uid("phase_res_ext")

test_src_phase = uid("phase_src_test")
test_fw_phase = uid("phase_fw_test")

embed_ext_bf_id = uid("bf_embed_ext")
ext_proxy_id = uid("proxy_ext")
ext_dep_id = uid("dep_ext")
test_proxy_id = uid("proxy_app_for_test")
test_dep_id = uid("dep_app_for_test")

proj_cfg_list = uid("cfg_list_proj")
app_cfg_list = uid("cfg_list_app")
ext_cfg_list = uid("cfg_list_ext")
test_cfg_list = uid("cfg_list_test")

proj_debug, proj_release = uid("proj_dbg"), uid("proj_rel")
app_debug, app_release = uid("app_dbg"), uid("app_rel")
ext_debug, ext_release = uid("ext_dbg"), uid("ext_rel")
test_debug, test_release = uid("test_dbg"), uid("test_rel")

out = []
out.append("// !$*UTF8*$!\n{\n\tarchiveVersion = 1;\n\tclasses = {\n\t};\n\tobjectVersion = 56;\n\tobjects = {\n")

out.append("/* Begin PBXBuildFile section */")
for p, bid in app_build_files.items():
    out.append(f"\t\t{bid} /* {os.path.basename(p)} in Sources */ = {{isa = PBXBuildFile; fileRef = {file_refs[p][0]}; }};")
for p, bid in ext_build_files.items():
    out.append(f"\t\t{bid} /* {os.path.basename(p)} in Sources */ = {{isa = PBXBuildFile; fileRef = {file_refs[p][0]}; }};")
for p, bid in test_build_files.items():
    out.append(f"\t\t{bid} /* {os.path.basename(p)} in Sources */ = {{isa = PBXBuildFile; fileRef = {file_refs[p][0]}; }};")
out.append(f"\t\t{embed_ext_bf_id} /* KloakAutoFill.appex in Embed App Extensions */ = {{isa = PBXBuildFile; fileRef = {ext_prod_id}; settings = {{ATTRIBUTES = (RemoveHeadersOnCopy, ); }}; }};")
out.append("/* End PBXBuildFile section */\n")

out.append("/* Begin PBXContainerItemProxy section */")
out.append(f"\t\t{ext_proxy_id} = {{\n\t\t\tisa = PBXContainerItemProxy;\n\t\t\tcontainerPortal = {proj_id};\n\t\t\tproxyType = 1;\n\t\t\tremoteGlobalIDString = {ext_target_id};\n\t\t\tremoteInfo = KloakAutoFill;\n\t\t}};")
out.append(f"\t\t{test_proxy_id} = {{\n\t\t\tisa = PBXContainerItemProxy;\n\t\t\tcontainerPortal = {proj_id};\n\t\t\tproxyType = 1;\n\t\t\tremoteGlobalIDString = {app_target_id};\n\t\t\tremoteInfo = Kloak;\n\t\t}};")
out.append("/* End PBXContainerItemProxy section */\n")

out.append("/* Begin PBXCopyFilesBuildPhase section */")
out.append(f"""\t\t{app_embed_ext_phase} /* Embed App Extensions */ = {{
\t\t\tisa = PBXCopyFilesBuildPhase;
\t\t\tbuildActionMask = 2147483647;
\t\t\tdstPath = "";
\t\t\tdstSubfolderSpec = 13;
\t\t\tfiles = (
\t\t\t\t{embed_ext_bf_id} /* KloakAutoFill.appex in Embed App Extensions */,
\t\t\t);
\t\t\tname = "Embed App Extensions";
\t\t\trunOnlyForDeploymentPostprocessing = 0;
\t\t}};""")
out.append("/* End PBXCopyFilesBuildPhase section */\n")

out.append("/* Begin PBXFileReference section */")
for p, (fid, name, ftype) in file_refs.items():
    out.append(f"\t\t{fid} /* {name} */ = {{isa = PBXFileReference; lastKnownFileType = \"{ftype}\"; path = \"{p}\"; sourceTree = \"<group>\"; }};")
out.append(f"\t\t{app_prod_id} /* Kloak.app */ = {{isa = PBXFileReference; explicitFileType = wrapper.application; includeInIndex = 0; path = Kloak.app; sourceTree = BUILT_PRODUCTS_DIR; }};")
out.append(f"\t\t{ext_prod_id} /* KloakAutoFill.appex */ = {{isa = PBXFileReference; explicitFileType = \"wrapper.app-extension\"; includeInIndex = 0; path = KloakAutoFill.appex; sourceTree = BUILT_PRODUCTS_DIR; }};")
out.append(f"\t\t{test_prod_id} /* KloakTests.xctest */ = {{isa = PBXFileReference; explicitFileType = wrapper.cfbundle; includeInIndex = 0; path = KloakTests.xctest; sourceTree = BUILT_PRODUCTS_DIR; }};")
out.append("/* End PBXFileReference section */\n")

out.append("/* Begin PBXFrameworksBuildPhase section */")
for ph in [app_fw_phase, ext_fw_phase, test_fw_phase]:
    out.append(f"\t\t{ph} = {{\n\t\t\tisa = PBXFrameworksBuildPhase;\n\t\t\tbuildActionMask = 2147483647;\n\t\t\tfiles = (\n\t\t\t);\n\t\t\trunOnlyForDeploymentPostprocessing = 0;\n\t\t}};")
out.append("/* End PBXFrameworksBuildPhase section */\n")

out.append("/* Begin PBXGroup section */")
out.append(f"\t\t{main_group_id} = {{\n\t\t\tisa = PBXGroup;\n\t\t\tchildren = (")
for p, (fid, name, _) in file_refs.items():
    out.append(f"\t\t\t\t{fid} /* {name} */,")
out.append(f"\t\t\t\t{products_group_id} /* Products */,")
out.append("\t\t\t);\n\t\t\tsourceTree = \"<group>\";\n\t\t};")
out.append(f"\t\t{products_group_id} /* Products */ = {{\n\t\t\tisa = PBXGroup;\n\t\t\tchildren = (\n\t\t\t\t{app_prod_id},\n\t\t\t\t{ext_prod_id},\n\t\t\t\t{test_prod_id},\n\t\t\t);\n\t\t\tname = Products;\n\t\t\tsourceTree = \"<group>\";\n\t\t}};")
out.append("/* End PBXGroup section */\n")

out.append("/* Begin PBXNativeTarget section */")
out.append(f"""\t\t{ext_target_id} /* KloakAutoFill */ = {{
\t\t\tisa = PBXNativeTarget;
\t\t\tbuildConfigurationList = {ext_cfg_list};
\t\t\tbuildPhases = (
\t\t\t\t{ext_src_phase},
\t\t\t\t{ext_fw_phase},
\t\t\t\t{ext_res_phase},
\t\t\t);
\t\t\tbuildRules = ();
\t\t\tdependencies = ();
\t\t\tname = KloakAutoFill;
\t\t\tproductName = KloakAutoFill;
\t\t\tproductReference = {ext_prod_id};
\t\t\tproductType = "com.apple.product-type.app-extension";
\t\t}};""")
out.append(f"""\t\t{app_target_id} /* Kloak */ = {{
\t\t\tisa = PBXNativeTarget;
\t\t\tbuildConfigurationList = {app_cfg_list};
\t\t\tbuildPhases = (
\t\t\t\t{app_src_phase},
\t\t\t\t{app_fw_phase},
\t\t\t\t{app_res_phase},
\t\t\t\t{app_embed_ext_phase},
\t\t\t);
\t\t\tbuildRules = ();
\t\t\tdependencies = (
\t\t\t\t{ext_dep_id},
\t\t\t);
\t\t\tname = Kloak;
\t\t\tproductName = Kloak;
\t\t\tproductReference = {app_prod_id};
\t\t\tproductType = "com.apple.product-type.application";
\t\t}};""")
out.append(f"""\t\t{test_target_id} /* KloakTests */ = {{
\t\t\tisa = PBXNativeTarget;
\t\t\tbuildConfigurationList = {test_cfg_list};
\t\t\tbuildPhases = (
\t\t\t\t{test_src_phase},
\t\t\t\t{test_fw_phase},
\t\t\t);
\t\t\tbuildRules = ();
\t\t\tdependencies = (
\t\t\t\t{test_dep_id},
\t\t\t);
\t\t\tname = KloakTests;
\t\t\tproductName = KloakTests;
\t\t\tproductReference = {test_prod_id};
\t\t\tproductType = "com.apple.product-type.bundle.unit-test";
\t\t}};""")
out.append("/* End PBXNativeTarget section */\n")

out.append("/* Begin PBXProject section */")
out.append(f"""\t\t{proj_id} = {{
\t\t\tisa = PBXProject;
\t\t\tattributes = {{
\t\t\t\tBuildIndependentTargetsInParallel = 1;
\t\t\t\tLastUpgradeCheck = 1600;
\t\t\t\tTargetAttributes = {{
\t\t\t\t\t{test_target_id} = {{ TestTargetID = {app_target_id}; }};
\t\t\t\t}};
\t\t\t}};
\t\t\tbuildConfigurationList = {proj_cfg_list};
\t\t\tcompatibilityVersion = "Xcode 14.0";
\t\t\tdevelopmentRegion = en;
\t\t\thasScannedForEncodings = 0;
\t\t\tknownRegions = (en, Base);
\t\t\tmainGroup = {main_group_id};
\t\t\tproductRefGroup = {products_group_id};
\t\t\tprojectDirPath = "";
\t\t\tprojectRoot = "";
\t\t\ttargets = (
\t\t\t\t{app_target_id},
\t\t\t\t{ext_target_id},
\t\t\t\t{test_target_id},
\t\t\t);
\t\t}};""")
out.append("/* End PBXProject section */\n")

out.append("/* Begin PBXResourcesBuildPhase section */")
for ph in [app_res_phase, ext_res_phase]:
    out.append(f"\t\t{ph} = {{\n\t\t\tisa = PBXResourcesBuildPhase;\n\t\t\tbuildActionMask = 2147483647;\n\t\t\tfiles = (\n\t\t\t);\n\t\t\trunOnlyForDeploymentPostprocessing = 0;\n\t\t}};")
out.append("/* End PBXResourcesBuildPhase section */\n")

out.append("/* Begin PBXSourcesBuildPhase section */")
for ph, plist, bmap in [(app_src_phase, app_rel, app_build_files), (ext_src_phase, ext_rel, ext_build_files), (test_src_phase, test_rel, test_build_files)]:
    out.append(f"\t\t{ph} = {{\n\t\t\tisa = PBXSourcesBuildPhase;\n\t\t\tbuildActionMask = 2147483647;\n\t\t\tfiles = (")
    for p in plist:
        out.append(f"\t\t\t\t{bmap[p]},")
    out.append("\t\t\t);\n\t\t\trunOnlyForDeploymentPostprocessing = 0;\n\t\t};")
out.append("/* End PBXSourcesBuildPhase section */\n")

out.append("/* Begin PBXTargetDependency section */")
out.append(f"\t\t{ext_dep_id} = {{\n\t\t\tisa = PBXTargetDependency;\n\t\t\ttarget = {ext_target_id};\n\t\t\ttargetProxy = {ext_proxy_id};\n\t\t}};")
out.append(f"\t\t{test_dep_id} = {{\n\t\t\tisa = PBXTargetDependency;\n\t\t\ttarget = {app_target_id};\n\t\t\ttargetProxy = {test_proxy_id};\n\t\t}};")
out.append("/* End PBXTargetDependency section */\n")

out.append("/* Begin XCBuildConfiguration section */")
for cid, cname in [(proj_debug, "Debug"), (proj_release, "Release")]:
    out.append(f"""\t\t{cid} /* {cname} */ = {{
\t\t\tisa = XCBuildConfiguration;
\t\t\tbuildSettings = {{
\t\t\t\tALWAYS_SEARCH_USER_PATHS = NO;
\t\t\t\tENABLE_TESTABILITY = YES;
\t\t\t\tIPHONEOS_DEPLOYMENT_TARGET = 17.0;
\t\t\t\tSDKROOT = iphoneos;
\t\t\t\tSUPPORTED_PLATFORMS = "iphoneos iphonesimulator";
\t\t\t\tSWIFT_VERSION = 5.0;
\t\t\t\tTARGETED_DEVICE_FAMILY = "1,2";
\t\t\t}};
\t\t\tname = {cname};
\t\t}};""")

for cid, cname in [(app_debug, "Debug"), (app_release, "Release")]:
    out.append(f"""\t\t{cid} /* {cname} */ = {{
\t\t\tisa = XCBuildConfiguration;
\t\t\tbuildSettings = {{
\t\t\t\tCODE_SIGN_ENTITLEMENTS = Kloak.entitlements;
\t\t\t\tCODE_SIGNING_ALLOWED = NO;
\t\t\t\tGENERATE_INFOPLIST_FILE = NO;
\t\t\t\tINFOPLIST_FILE = Resources/Info.plist;
\t\t\t\tLD_RUNPATH_SEARCH_PATHS = ("$(inherited)", "@executable_path/Frameworks");
\t\t\t\tPRODUCT_BUNDLE_IDENTIFIER = app.kloak.mobile;
\t\t\t\tPRODUCT_NAME = "$(TARGET_NAME)";
\t\t\t\tSWIFT_VERSION = 5.0;
\t\t\t}};
\t\t\tname = {cname};
\t\t}};""")

for cid, cname in [(ext_debug, "Debug"), (ext_release, "Release")]:
    out.append(f"""\t\t{cid} /* {cname} */ = {{
\t\t\tisa = XCBuildConfiguration;
\t\t\tbuildSettings = {{
\t\t\t\tAPPLICATION_EXTENSION_API_ONLY = YES;
\t\t\t\tCODE_SIGN_ENTITLEMENTS = KloakAutoFill.entitlements;
\t\t\t\tCODE_SIGNING_ALLOWED = NO;
\t\t\t\tGENERATE_INFOPLIST_FILE = NO;
\t\t\t\tINFOPLIST_FILE = AutoFillExtension/Info.plist;
\t\t\t\tLD_RUNPATH_SEARCH_PATHS = ("$(inherited)", "@executable_path/Frameworks", "@executable_path/../../Frameworks");
\t\t\t\tPRODUCT_BUNDLE_IDENTIFIER = app.kloak.mobile.autofill;
\t\t\t\tPRODUCT_NAME = "$(TARGET_NAME)";
\t\t\t\tSKIP_INSTALL = YES;
\t\t\t\tSWIFT_VERSION = 5.0;
\t\t\t}};
\t\t\tname = {cname};
\t\t}};""")

for cid, cname in [(test_debug, "Debug"), (test_release, "Release")]:
    out.append(f"""\t\t{cid} /* {cname} */ = {{
\t\t\tisa = XCBuildConfiguration;
\t\t\tbuildSettings = {{
\t\t\t\tBUNDLE_LOADER = "$(TEST_HOST)";
\t\t\t\tCODE_SIGNING_ALLOWED = NO;
\t\t\t\tGENERATE_INFOPLIST_FILE = YES;
\t\t\t\tPRODUCT_BUNDLE_IDENTIFIER = app.kloak.mobile.tests;
\t\t\t\tPRODUCT_NAME = "$(TARGET_NAME)";
\t\t\t\tSWIFT_VERSION = 5.0;
\t\t\t\tTEST_HOST = "$(BUILT_PRODUCTS_DIR)/Kloak.app/$(BUNDLE_EXECUTABLE_FOLDER_PATH)/Kloak";
\t\t\t}};
\t\t\tname = {cname};
\t\t}};""")
out.append("/* End XCBuildConfiguration section */\n")

out.append("/* Begin XCConfigurationList section */")
for clid, cids, defcfg in [
    (proj_cfg_list, (proj_debug, proj_release), "Debug"),
    (app_cfg_list, (app_debug, app_release), "Debug"),
    (ext_cfg_list, (ext_debug, ext_release), "Debug"),
    (test_cfg_list, (test_debug, test_release), "Debug"),
]:
    out.append(f"""\t\t{clid} = {{
\t\t\tisa = XCConfigurationList;
\t\t\tbuildConfigurations = (
\t\t\t\t{cids[0]} /* Debug */,
\t\t\t\t{cids[1]} /* Release */,
\t\t\t);
\t\t\tdefaultConfigurationIsVisible = 0;
\t\t\tdefaultConfigurationName = {defcfg};
\t\t}};""")
out.append("/* End XCConfigurationList section */\n")

out.append(f"\t}};\n\trootObject = {proj_id};\n}}")

proj_dir = os.path.join(BASE_DIR, "KloakMobile.xcodeproj")
schemes_dir = os.path.join(proj_dir, "xcshareddata", "xcschemes")
os.makedirs(schemes_dir, exist_ok=True)
with open(os.path.join(proj_dir, "project.pbxproj"), "w") as f:
    f.write("\n".join(out))

scheme_xml = f"""<?xml version="1.0" encoding="UTF-8"?>
<Scheme
   LastUpgradeVersion = "1600"
   version = "1.7">
   <BuildAction
      parallelizeBuildables = "YES"
      buildImplicitDependencies = "YES">
      <BuildActionEntries>
         <BuildActionEntry
            buildForTesting = "YES"
            buildForRunning = "YES"
            buildForProfiling = "YES"
            buildForArchiving = "YES"
            buildForAnalyzing = "YES">
            <BuildableReference
               BuildableIdentifier = "primary"
               BlueprintIdentifier = "{app_target_id}"
               BuildableName = "Kloak.app"
               BlueprintName = "Kloak"
               ReferencedContainer = "container:KloakMobile.xcodeproj">
            </BuildableReference>
         </BuildActionEntry>
      </BuildActionEntries>
   </BuildAction>
   <TestAction
      buildConfiguration = "Debug"
      selectedDebuggerIdentifier = "Xcode.DebuggerFoundation.Debugger.LLDB"
      selectedLauncherIdentifier = "Xcode.DebuggerFoundation.Launcher.LLDB"
      shouldUseLaunchSchemeArgsEnv = "YES">
      <Testables>
         <TestableReference
            skipped = "NO">
            <BuildableReference
               BuildableIdentifier = "primary"
               BlueprintIdentifier = "{test_target_id}"
               BuildableName = "KloakTests.xctest"
               BlueprintName = "KloakTests"
               ReferencedContainer = "container:KloakMobile.xcodeproj">
            </BuildableReference>
         </TestableReference>
      </Testables>
   </TestAction>
   <LaunchAction
      buildConfiguration = "Debug"
      selectedDebuggerIdentifier = "Xcode.DebuggerFoundation.Debugger.LLDB"
      selectedLauncherIdentifier = "Xcode.DebuggerFoundation.Launcher.LLDB"
      launchStyle = "0"
      useCustomWorkingDirectory = "NO"
      ignoresPersistentStateOnLaunch = "NO"
      debugDocumentVersioning = "YES"
      allowLocationSimulation = "YES">
      <BuildableProductRunnable runnableDebuggingMode = "0">
         <BuildableReference
            BuildableIdentifier = "primary"
            BlueprintIdentifier = "{app_target_id}"
            BuildableName = "Kloak.app"
            BlueprintName = "Kloak"
            ReferencedContainer = "container:KloakMobile.xcodeproj">
         </BuildableReference>
      </BuildableProductRunnable>
   </LaunchAction>
</Scheme>
"""
with open(os.path.join(schemes_dir, "Kloak.xcscheme"), "w") as f:
    f.write(scheme_xml)

print(f"Generated {proj_dir} with Kloak ({len(app_rel)} files), KloakAutoFill ({len(ext_rel)} files), KloakTests ({len(test_rel)} files)")
