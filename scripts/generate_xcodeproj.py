import os
import glob
import uuid

def gen_id():
    return uuid.uuid4().hex[:24].upper()

BASE_DIR = os.path.join("packages", "macos-app")

# Discover all Swift source files dynamically so new files are never left behind
all_app_swift = sorted(
    os.path.relpath(p, BASE_DIR).replace("\\", "/")
    for p in glob.glob(os.path.join(BASE_DIR, "Sources", "KloakApp", "**", "*.swift"), recursive=True)
)

helper_excluded = {
    "Sources/KloakApp/KloakApp.swift",
    "Sources/KloakApp/Services/WindowSizeManager.swift",
    "Sources/KloakApp/Services/AccessibilityAutofillService.swift",
}

helper_swift = ["Sources/KloakHelper/HelperMain.swift"] + [
    p for p in all_app_swift
    if p not in helper_excluded and (
        p.startswith("Sources/KloakApp/Models/")
        or p.startswith("Sources/KloakApp/Services/")
        or p == "Sources/KloakApp/UI/LiquidGlassTheme.swift"
    )
]

resource_and_meta = [
    ("AppIcon.icon", "AppIcon.icon", "folder"),
    ("Info.plist", "Info.plist", "text.plist.xml"),
    ("Kloak.entitlements", "Kloak.entitlements", "text.plist.entitlements"),
    ("HelperInfo.plist", "Sources/KloakHelper/HelperInfo.plist", "text.plist.xml"),
    ("KloakHelper.entitlements", "Sources/KloakHelper/KloakHelper.entitlements", "text.plist.entitlements"),
]

file_refs = {}  # rel_path -> (fid, name, ftype)
for rel_path in sorted(set(all_app_swift + ["Sources/KloakHelper/HelperMain.swift"])):
    name = os.path.basename(rel_path)
    file_refs[rel_path] = (gen_id(), name, "sourcecode.swift")

for name, rel_path, ftype in resource_and_meta:
    file_refs[rel_path] = (gen_id(), name, ftype)

app_build_files = {}
for rel_path in all_app_swift:
    app_build_files[rel_path] = gen_id()

helper_build_files = {}
for rel_path in helper_swift:
    helper_build_files[rel_path] = gen_id()

app_icon_res_build_id = gen_id()
helper_icon_res_build_id = gen_id()

proj_id = gen_id()
app_target_id = gen_id()
helper_target_id = gen_id()
target_dep_id = gen_id()
container_proxy_id = gen_id()

app_sources_phase = gen_id()
app_resources_phase = gen_id()
app_frameworks_phase = gen_id()
app_embed_helper_phase = gen_id()
embed_helper_build_file_id = gen_id()

helper_sources_phase = gen_id()
helper_resources_phase = gen_id()
helper_frameworks_phase = gen_id()

main_group_id = gen_id()
products_group_id = gen_id()
app_product_ref_id = gen_id()
helper_product_ref_id = gen_id()

config_list_id = gen_id()
app_config_list_id = gen_id()
helper_config_list_id = gen_id()

proj_debug_cfg = gen_id()
proj_release_cfg = gen_id()
app_debug_cfg = gen_id()
app_release_cfg = gen_id()
helper_debug_cfg = gen_id()
helper_release_cfg = gen_id()

out = []
out.append("// !$*UTF8*$!")
out.append("{\n\tarchiveVersion = 1;\n\tclasses = {\n\t};\n\tobjectVersion = 56;\n\tobjects = {")

# PBXBuildFile
out.append("\n/* Begin PBXBuildFile section */")
for rel_path, bid in app_build_files.items():
    fid, name, _ = file_refs[rel_path]
    out.append(f"\t\t{bid} /* {name} in Sources */ = {{isa = PBXBuildFile; fileRef = {fid} /* {name} */; }};")
for rel_path, bid in helper_build_files.items():
    fid, name, _ = file_refs[rel_path]
    out.append(f"\t\t{bid} /* {name} in Sources */ = {{isa = PBXBuildFile; fileRef = {fid} /* {name} */; }};")
out.append(f"\t\t{app_icon_res_build_id} /* AppIcon.icon in Resources */ = {{isa = PBXBuildFile; fileRef = {file_refs['AppIcon.icon'][0]} /* AppIcon.icon */; }};")
out.append(f"\t\t{helper_icon_res_build_id} /* AppIcon.icon in Resources */ = {{isa = PBXBuildFile; fileRef = {file_refs['AppIcon.icon'][0]} /* AppIcon.icon */; }};")
out.append(f"\t\t{embed_helper_build_file_id} /* KloakHelper.app in Embed Core Helper */ = {{isa = PBXBuildFile; fileRef = {helper_product_ref_id} /* KloakHelper.app */; settings = {{ATTRIBUTES = (CodeSignOnCopy, RemoveHeadersOnCopy, ); }}; }};")
out.append("/* End PBXBuildFile section */\n")

# PBXContainerItemProxy & PBXTargetDependency
out.append("/* Begin PBXContainerItemProxy section */")
out.append(f"""\t\t{container_proxy_id} /* PBXContainerItemProxy */ = {{
\t\t\tisa = PBXContainerItemProxy;
\t\t\tcontainerPortal = {proj_id} /* Project object */;
\t\t\tproxyType = 1;
\t\t\tremoteGlobalIDString = {helper_target_id};
\t\t\tremoteInfo = KloakHelper;
\t\t}};""")
out.append("/* End PBXContainerItemProxy section */\n")

# PBXCopyFilesBuildPhase
out.append("/* Begin PBXCopyFilesBuildPhase section */")
out.append(f"""\t\t{app_embed_helper_phase} /* Embed Core Helper */ = {{
\t\t\tisa = PBXCopyFilesBuildPhase;
\t\t\tbuildActionMask = 2147483647;
\t\t\tdstPath = "Contents/Helpers";
\t\t\tdstSubfolderSpec = 1;
\t\t\tfiles = (
\t\t\t\t{embed_helper_build_file_id} /* KloakHelper.app in Embed Core Helper */,
\t\t\t);
\t\t\tname = "Embed Core Helper";
\t\t\trunOnlyForDeploymentPostprocessing = 0;
\t\t}};""")
out.append("/* End PBXCopyFilesBuildPhase section */\n")

# PBXFileReference
out.append("/* Begin PBXFileReference section */")
for rel_path, (fid, name, ftype) in file_refs.items():
    out.append(f"\t\t{fid} /* {name} */ = {{isa = PBXFileReference; lastKnownFileType = \"{ftype}\"; path = \"{rel_path}\"; sourceTree = \"<group>\"; }};")
out.append(f"\t\t{app_product_ref_id} /* Kloak.app */ = {{isa = PBXFileReference; explicitFileType = wrapper.application; includeInIndex = 0; path = Kloak.app; sourceTree = BUILT_PRODUCTS_DIR; }};")
out.append(f"\t\t{helper_product_ref_id} /* KloakHelper.app */ = {{isa = PBXFileReference; explicitFileType = wrapper.application; includeInIndex = 0; path = KloakHelper.app; sourceTree = BUILT_PRODUCTS_DIR; }};")
out.append("/* End PBXFileReference section */\n")

# PBXFrameworksBuildPhase
out.append("/* Begin PBXFrameworksBuildPhase section */")
out.append(f"\t\t{app_frameworks_phase} /* Frameworks */ = {{\n\t\t\tisa = PBXFrameworksBuildPhase;\n\t\t\tbuildActionMask = 2147483647;\n\t\t\tfiles = (\n\t\t\t);\n\t\t\trunOnlyForDeploymentPostprocessing = 0;\n\t\t}};")
out.append(f"\t\t{helper_frameworks_phase} /* Frameworks */ = {{\n\t\t\tisa = PBXFrameworksBuildPhase;\n\t\t\tbuildActionMask = 2147483647;\n\t\t\tfiles = (\n\t\t\t);\n\t\t\trunOnlyForDeploymentPostprocessing = 0;\n\t\t}};")
out.append("/* End PBXFrameworksBuildPhase section */\n")

# PBXGroup
out.append("/* Begin PBXGroup section */")
out.append(f"\t\t{main_group_id} = {{\n\t\t\tisa = PBXGroup;\n\t\t\tchildren = (")
for rel_path, (fid, name, _) in file_refs.items():
    out.append(f"\t\t\t\t{fid} /* {name} */,")
out.append(f"\t\t\t\t{products_group_id} /* Products */,")
out.append("\t\t\t);\n\t\t\tsourceTree = \"<group>\";\n\t\t};")
out.append(f"\t\t{products_group_id} /* Products */ = {{\n\t\t\tisa = PBXGroup;\n\t\t\tchildren = (\n\t\t\t\t{app_product_ref_id} /* Kloak.app */,\n\t\t\t\t{helper_product_ref_id} /* KloakHelper.app */,\n\t\t\t);\n\t\t\tname = Products;\n\t\t\tsourceTree = \"<group>\";\n\t\t}};")
out.append("/* End PBXGroup section */\n")

# PBXNativeTarget
out.append("/* Begin PBXNativeTarget section */")
out.append(f"""\t\t{helper_target_id} /* KloakHelper */ = {{
\t\t\tisa = PBXNativeTarget;
\t\t\tbuildConfigurationList = {helper_config_list_id} /* Build configuration list for PBXNativeTarget "KloakHelper" */;
\t\t\tbuildPhases = (
\t\t\t\t{helper_sources_phase} /* Sources */,
\t\t\t\t{helper_frameworks_phase} /* Frameworks */,
\t\t\t\t{helper_resources_phase} /* Resources */,
\t\t\t);
\t\t\tbuildRules = (
\t\t\t);
\t\t\tdependencies = (
\t\t\t);
\t\t\tname = KloakHelper;
\t\t\tproductName = KloakHelper;
\t\t\tproductReference = {helper_product_ref_id} /* KloakHelper.app */;
\t\t\tproductType = "com.apple.product-type.application";
\t\t}};""")
out.append(f"""\t\t{app_target_id} /* Kloak */ = {{
\t\t\tisa = PBXNativeTarget;
\t\t\tbuildConfigurationList = {app_config_list_id} /* Build configuration list for PBXNativeTarget "Kloak" */;
\t\t\tbuildPhases = (
\t\t\t\t{app_sources_phase} /* Sources */,
\t\t\t\t{app_frameworks_phase} /* Frameworks */,
\t\t\t\t{app_resources_phase} /* Resources */,
\t\t\t\t{app_embed_helper_phase} /* Embed Core Helper */,
\t\t\t);
\t\t\tbuildRules = (
\t\t\t);
\t\t\tdependencies = (
\t\t\t\t{target_dep_id} /* PBXTargetDependency */,
\t\t\t);
\t\t\tname = Kloak;
\t\t\tproductName = Kloak;
\t\t\tproductReference = {app_product_ref_id} /* Kloak.app */;
\t\t\tproductType = "com.apple.product-type.application";
\t\t}};""")
out.append("/* End PBXNativeTarget section */\n")

# PBXProject
out.append("/* Begin PBXProject section */")
out.append(f"""\t\t{proj_id} /* Project object */ = {{
\t\t\tisa = PBXProject;
\t\t\tattributes = {{
\t\t\t\tBuildIndependentTargetsInParallel = 1;
\t\t\t\tLastUpgradeCheck = 1600;
\t\t\t}};
\t\t\tbuildConfigurationList = {config_list_id} /* Build configuration list for PBXProject "Kloak" */;
\t\t\tcompatibilityVersion = "Xcode 14.0";
\t\t\tdevelopmentRegion = en;
\t\t\thasScannedForEncodings = 0;
\t\t\tknownRegions = (
\t\t\t\ten,
\t\t\t\tBase,
\t\t\t);
\t\t\tmainGroup = {main_group_id};
\t\t\tproductRefGroup = {products_group_id} /* Products */;
\t\t\tprojectDirPath = "";
\t\t\tprojectRoot = "";
\t\t\ttargets = (
\t\t\t\t{app_target_id} /* Kloak */,
\t\t\t\t{helper_target_id} /* KloakHelper */,
\t\t\t);
\t\t}};""")
out.append("/* End PBXProject section */\n")

# PBXResourcesBuildPhase
out.append("/* Begin PBXResourcesBuildPhase section */")
out.append(f"\t\t{app_resources_phase} /* Resources */ = {{\n\t\t\tisa = PBXResourcesBuildPhase;\n\t\t\tbuildActionMask = 2147483647;\n\t\t\tfiles = (\n\t\t\t\t{app_icon_res_build_id} /* AppIcon.icon in Resources */,\n\t\t\t);\n\t\t\trunOnlyForDeploymentPostprocessing = 0;\n\t\t}};")
out.append(f"\t\t{helper_resources_phase} /* Resources */ = {{\n\t\t\tisa = PBXResourcesBuildPhase;\n\t\t\tbuildActionMask = 2147483647;\n\t\t\tfiles = (\n\t\t\t\t{helper_icon_res_build_id} /* AppIcon.icon in Resources */,\n\t\t\t);\n\t\t\trunOnlyForDeploymentPostprocessing = 0;\n\t\t}};")
out.append("/* End PBXResourcesBuildPhase section */\n")

# PBXSourcesBuildPhase
out.append("/* Begin PBXSourcesBuildPhase section */")
out.append(f"\t\t{app_sources_phase} /* Sources */ = {{\n\t\t\tisa = PBXSourcesBuildPhase;\n\t\t\tbuildActionMask = 2147483647;\n\t\t\tfiles = (")
for rel_path in all_app_swift:
    name = os.path.basename(rel_path)
    out.append(f"\t\t\t\t{app_build_files[rel_path]} /* {name} in Sources */,")
out.append("\t\t\t);\n\t\t\trunOnlyForDeploymentPostprocessing = 0;\n\t\t};")

out.append(f"\t\t{helper_sources_phase} /* Sources */ = {{\n\t\t\tisa = PBXSourcesBuildPhase;\n\t\t\tbuildActionMask = 2147483647;\n\t\t\tfiles = (")
for rel_path in helper_swift:
    name = os.path.basename(rel_path)
    out.append(f"\t\t\t\t{helper_build_files[rel_path]} /* {name} in Sources */,")
out.append("\t\t\t);\n\t\t\trunOnlyForDeploymentPostprocessing = 0;\n\t\t};")
out.append("/* End PBXSourcesBuildPhase section */\n")

# PBXTargetDependency
out.append("/* Begin PBXTargetDependency section */")
out.append(f"""\t\t{target_dep_id} /* PBXTargetDependency */ = {{
\t\t\tisa = PBXTargetDependency;
\t\t\ttarget = {helper_target_id} /* KloakHelper */;
\t\t\ttargetProxy = {container_proxy_id} /* PBXContainerItemProxy */;
\t\t}};""")
out.append("/* End PBXTargetDependency section */\n")

def app_settings(bundle_id, plist_path, entitlements_path, extra_lines=""):
    return f"""\t\t\t\tCODE_SIGN_ENTITLEMENTS = {entitlements_path};
\t\t\t\tCODE_SIGN_IDENTITY = "-";
\t\t\t\tCODE_SIGN_STYLE = Manual;
\t\t\t\tCOMBINE_HIDPI_IMAGES = YES;
\t\t\t\tGENERATE_INFOPLIST_FILE = NO;
\t\t\t\tINFOPLIST_FILE = {plist_path};
\t\t\t\tINFOPLIST_KEY_CFBundleIconName = AppIcon;
\t\t\t\tINFOPLIST_KEY_CFBundleIconFile = AppIcon;
\t\t\t\tLD_RUNPATH_SEARCH_PATHS = (
\t\t\t\t\t"$(inherited)",
\t\t\t\t\t"@executable_path/../Frameworks",
\t\t\t\t);
\t\t\t\tMACOSX_DEPLOYMENT_TARGET = 14.0;
\t\t\t\tPRODUCT_BUNDLE_IDENTIFIER = {bundle_id};
\t\t\t\tPRODUCT_NAME = "$(TARGET_NAME)";
{extra_lines}\t\t\t\tSWIFT_VERSION = 5.0;"""

# XCBuildConfiguration
out.append("/* Begin XCBuildConfiguration section */")
for cid, cname in [(proj_debug_cfg, "Debug"), (proj_release_cfg, "Release")]:
    out.append(f"""\t\t{cid} /* {cname} */ = {{
\t\t\tisa = XCBuildConfiguration;
\t\t\tbuildSettings = {{
\t\t\t\tALWAYS_SEARCH_USER_PATHS = NO;
\t\t\t\tCLANG_ANALYZER_NONNULL = YES;
\t\t\t\tMACOSX_DEPLOYMENT_TARGET = 14.0;
\t\t\t\tSDKROOT = macosx;
\t\t\t\tSWIFT_VERSION = 5.0;
\t\t\t}};
\t\t\tname = {cname};
\t\t}};""")

for cid, cname in [(app_debug_cfg, "Debug"), (app_release_cfg, "Release")]:
    out.append(f"""\t\t{cid} /* {cname} */ = {{
\t\t\tisa = XCBuildConfiguration;
\t\t\tbuildSettings = {{
{app_settings("com.kloak.app", "Info.plist", "Kloak.entitlements")}
\t\t\t}};
\t\t\tname = {cname};
\t\t}};""")

for cid, cname in [(helper_debug_cfg, "Debug"), (helper_release_cfg, "Release")]:
    out.append(f"""\t\t{cid} /* {cname} */ = {{
\t\t\tisa = XCBuildConfiguration;
\t\t\tbuildSettings = {{
{app_settings("com.kloak.helper", "Sources/KloakHelper/HelperInfo.plist", "Sources/KloakHelper/KloakHelper.entitlements", '\t\t\t\tSWIFT_ACTIVE_COMPILATION_CONDITIONS = "KLOAK_HELPER";\n')}
\t\t\t}};
\t\t\tname = {cname};
\t\t}};""")
out.append("/* End XCBuildConfiguration section */\n")

# XCConfigurationList
out.append("/* Begin XCConfigurationList section */")
out.append(f"""\t\t{config_list_id} /* Build configuration list for PBXProject "Kloak" */ = {{
\t\t\tisa = XCConfigurationList;
\t\t\tbuildConfigurations = (
\t\t\t\t{proj_debug_cfg} /* Debug */,
\t\t\t\t{proj_release_cfg} /* Release */,
\t\t\t);
\t\t\tdefaultConfigurationIsVisible = 0;
\t\t\tdefaultConfigurationName = Release;
\t\t}};""")
out.append(f"""\t\t{app_config_list_id} /* Build configuration list for PBXNativeTarget "Kloak" */ = {{
\t\t\tisa = XCConfigurationList;
\t\t\tbuildConfigurations = (
\t\t\t\t{app_debug_cfg} /* Debug */,
\t\t\t\t{app_release_cfg} /* Release */,
\t\t\t);
\t\t\tdefaultConfigurationIsVisible = 0;
\t\t\tdefaultConfigurationName = Release;
\t\t}};""")
out.append(f"""\t\t{helper_config_list_id} /* Build configuration list for PBXNativeTarget "KloakHelper" */ = {{
\t\t\tisa = XCConfigurationList;
\t\t\tbuildConfigurations = (
\t\t\t\t{helper_debug_cfg} /* Debug */,
\t\t\t\t{helper_release_cfg} /* Release */,
\t\t\t);
\t\t\tdefaultConfigurationIsVisible = 0;
\t\t\tdefaultConfigurationName = Release;
\t\t}};""")
out.append("/* End XCConfigurationList section */\n")

out.append("\t};\n\trootObject = " + proj_id + " /* Project object */;\n}")

proj_dir = os.path.join(BASE_DIR, "Kloak.xcodeproj")
schemes_dir = os.path.join(proj_dir, "xcshareddata", "xcschemes")
os.makedirs(schemes_dir, exist_ok=True)
with open(os.path.join(proj_dir, "project.pbxproj"), "w") as f:
    f.write("\n".join(out))

def write_scheme(target_name, blueprint_id, product_name):
    xml = f"""<?xml version="1.0" encoding="UTF-8"?>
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
               BlueprintIdentifier = "{blueprint_id}"
               BuildableName = "{product_name}"
               BlueprintName = "{target_name}"
               ReferencedContainer = "container:Kloak.xcodeproj">
            </BuildableReference>
         </BuildActionEntry>
      </BuildActionEntries>
   </BuildAction>
   <LaunchAction
      buildConfiguration = "Debug"
      selectedDebuggerIdentifier = "Xcode.DebuggerFoundation.Debugger.LLDB"
      selectedLauncherIdentifier = "Xcode.DebuggerFoundation.Launcher.LLDB"
      launchStyle = "0"
      useCustomWorkingDirectory = "NO"
      ignoresPersistentStateOnLaunch = "NO"
      debugDocumentVersioning = "YES"
      debugServiceExtension = "internal"
      allowLocationSimulation = "YES">
      <BuildableProductRunnable
         runnableDebuggingMode = "0">
         <BuildableReference
            BuildableIdentifier = "primary"
            BlueprintIdentifier = "{blueprint_id}"
            BuildableName = "{product_name}"
            BlueprintName = "{target_name}"
            ReferencedContainer = "container:Kloak.xcodeproj">
         </BuildableReference>
      </BuildableProductRunnable>
   </LaunchAction>
   <ArchiveAction
      buildConfiguration = "Release"
      revealArchiveInOrganizer = "YES">
   </ArchiveAction>
</Scheme>
"""
    with open(os.path.join(schemes_dir, f"{target_name}.xcscheme"), "w") as f:
        f.write(xml)

write_scheme("Kloak", app_target_id, "Kloak.app")
write_scheme("KloakHelper", helper_target_id, "KloakHelper.app")

print(f"Generated {proj_dir}/project.pbxproj with Kloak ({len(all_app_swift)} files) + KloakHelper ({len(helper_swift)} files)!")
