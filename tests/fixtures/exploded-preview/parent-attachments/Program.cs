using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text.Encodings.Web;
using System.Text.Json;
using System.Xml.Linq;
using L5xploderLib;
using L5xploderLib.Services;
const string prefix = "<RSLogix5000Content SchemaRevision=\"1.0\" SoftwareRevision=\"34.01\" TargetName=\"Fixture\" TargetType=\"Controller\">";
const string optionsText = "schema_version: 2\nserialization_format: Xml\nxml_attribute_per_line: false\nomit_export_date: true\nunsafe_skip_dependency_check: false\n";
const string markerTag = "<Tag Name=\"DetachedTagMarker\" TagType=\"Base\" DataType=\"DINT\"><Data Format=\"Decorated\"><DataValue DataType=\"DINT\" Value=\"139\"/></Data></Tag>";
const string markerProgram = "<Program Name=\"DetachedProgramMarker\"><Tags/><Routines/></Program>";
var cases = new List<ProbeCase>();
string Skeleton(string controllerAttribute, string collections) => prefix + $"<Controller Name=\"Fixture\"{controllerAttribute}>" + collections + "</Controller></RSLogix5000Content>";
foreach (var scope in new[] { "controller-tags", "controller-programs", "program-tags" }) {
  var collection = scope == "controller-programs" ? "Programs" : "Tags";
  foreach (var variant in new[] { "plain", "local-namespace", "inherited-namespace", "local-empty-reset", "inherited-empty-reset", "mixed-unknown-first", "mixed-eligible-first", "duplicate-eligible", "root-inherited-namespace", "root-controller-empty-reset", "root-collection-empty-reset-only" }) {
    if (scope == "program-tags" && variant.StartsWith("root-")) continue;
    string parentAttrs = variant is "inherited-namespace" or "inherited-empty-reset" ? " xmlns=\"urn:vendor-unknown\"" : "";
    string wrappers = variant switch {
      "plain" or "root-inherited-namespace" or "root-controller-empty-reset" => $"<{collection}/>",
      "root-collection-empty-reset-only" => $"<{collection} xmlns=\"\"/>",
      "local-namespace" => $"<{collection} xmlns=\"urn:vendor-unknown\"/>",
      "inherited-namespace" => $"<{collection}/>",
      "local-empty-reset" or "inherited-empty-reset" => $"<{collection} xmlns=\"\"/>",
      "mixed-unknown-first" => $"<{collection} xmlns=\"urn:vendor-unknown\"><UnknownMarker/></{collection}><{collection}/>",
      "mixed-eligible-first" => $"<{collection}/><{collection} xmlns=\"urn:vendor-unknown\"><UnknownMarker/></{collection}>",
      "duplicate-eligible" => $"<{collection}/><{collection}/>",
      _ => throw new Exception()
    };
    if (variant == "root-controller-empty-reset") parentAttrs = " xmlns=\"\"";
    var files = new List<InputFile>();
    string skeleton;
    if (scope == "program-tags") {
      skeleton = Skeleton("", "<Tags/><Programs/>");
      files.Add(new("Programs/Physical/Physical.xml", $"<Program Name=\"SemanticOwner\"{parentAttrs}>{wrappers}<Routines xmlns=\"\"/></Program>"));
      files.Add(new("Programs/Physical/Tags/Detached.xml", markerTag));
    } else {
      skeleton = Skeleton(parentAttrs, scope == "controller-tags" ? wrappers + "<Programs xmlns=\"\"/>" : "<Tags xmlns=\"\"/>" + wrappers);
      files.Add(scope == "controller-tags" ? new("Tags/Detached.xml", markerTag) : new("Programs/Physical/Physical.xml", markerProgram));
    }
    if (variant.StartsWith("root-")) skeleton = skeleton.Replace("<RSLogix5000Content SchemaRevision", "<RSLogix5000Content xmlns=\"urn:vendor-unknown\" SchemaRevision");
    cases.Add(new(scope + "-" + variant, scope, variant, skeleton, files.ToArray()));
  }
}
if (args.Length != 1) throw new ArgumentException("Pass the absolute fixture directory.");
var fixture = Path.GetFullPath(args[0]);
var previousDirectory = Environment.CurrentDirectory;
var temporary = Path.Combine(Path.GetTempPath(), "parent-attachments-139-" + Guid.NewGuid());
Directory.CreateDirectory(temporary);
Environment.CurrentDirectory = temporary;
try {
Directory.CreateDirectory("inputs");
Directory.CreateDirectory("oracles");
var results = new List<object>();
var sourceCases = new List<object>();
foreach (var test in cases) {
  var preview = Path.GetFullPath(Path.Combine("inputs", test.Id + ".preview"));
  var content = Path.Combine(preview, "RSLogix5000Content");
  Directory.CreateDirectory(content);
  File.WriteAllText(Path.Combine(content, "RSLogix5000Content.xml"), test.Skeleton);
  File.WriteAllText(Path.Combine(content, "export-options.yaml"), optionsText);
  foreach (var file in test.Files) { var path = Path.Combine(content, file.Path); Directory.CreateDirectory(Path.GetDirectoryName(path)!); File.WriteAllText(path, file.Xml); }
  var options = L5xSerializationOptions.LoadFromExplodedDir(preview)!;
  var output = Path.GetFullPath(Path.Combine("oracles", test.Id + ".L5X"));
  L5xImploder.Implode(output, L5xDefaultConfig.DefaultConfig, PersistenceServiceFactory.Create(options, preview));
  var document = XDocument.Load(output);
  var markers = document.Descendants().Where(element => element.Attribute("Name")?.Value is "DetachedTagMarker" or "DetachedProgramMarker").Select(element => new { element = element.Name.ToString(), name = element.Attribute("Name")!.Value, parent = element.Parent?.Name.ToString(), parentNamespace = element.Parent?.Name.NamespaceName }).ToArray();
  var files = test.Files.Select(file => new KeyValuePair<string, string>("RSLogix5000Content/" + file.Path, file.Xml))
    .Append(new("RSLogix5000Content/RSLogix5000Content.xml", test.Skeleton))
    .Append(new("RSLogix5000Content/export-options.yaml", optionsText))
    .OrderBy(file => file.Key, StringComparer.Ordinal).ToDictionary(file => file.Key, file => file.Value);
  sourceCases.Add(new { id = test.Id, scope = test.Scope, nativeConsumed = markers.Length, ambiguous = test.Variant == "duplicate-eligible", files });
  results.Add(new { id = test.Id, scope = test.Scope, variant = test.Variant, consumedMarkerCount = markers.Length, markers, oracle = "oracles/" + test.Id + ".L5X", preview = "inputs/" + test.Id + ".preview" });
}
var json = new JsonSerializerOptions { WriteIndented = true, Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping };
File.WriteAllText("native-results.json", JsonSerializer.Serialize(new { producerCommit = "923a9675a53637515c8a5088ff7eed41a9b3eb82", runtime = RuntimeInformation.FrameworkDescription, vendorAssemblySha256 = Convert.ToHexStringLower(SHA256.HashData(File.ReadAllBytes(typeof(L5xImploder).Assembly.Location))), cases = results }, json));
File.WriteAllText(Path.Combine(fixture, "source-cases.json"), JsonSerializer.Serialize(sourceCases, json) + "\n");
Console.WriteLine($"Generated {results.Count} actual pinned-vendor attachment cases.");
} finally { Environment.CurrentDirectory = previousDirectory; Directory.Delete(temporary, true); }
record InputFile(string Path, string Xml);
record ProbeCase(string Id, string Scope, string Variant, string Skeleton, InputFile[] Files);
