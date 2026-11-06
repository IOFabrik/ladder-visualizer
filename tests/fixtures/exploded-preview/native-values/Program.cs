using System.Security.Cryptography;
using System.Text.Json;
using L5xploderLib;
using L5xploderLib.Services;

if (args.Length != 1) throw new ArgumentException("Pass the absolute native-values fixture directory.");
var fixture = Path.GetFullPath(args[0]);
var assembly = typeof(L5xImploder).Assembly.Location;
var producerSha256 = Convert.ToHexStringLower(SHA256.HashData(File.ReadAllBytes(assembly)));
if (producerSha256 != "c451131d4b62d3d8e7b39c11e72ecbeee9424ef5c8ce32def46c85d589cc1a9c")
    throw new InvalidOperationException("The loaded producer does not match the pinned fixture producer.");
var settings = new JsonSerializerOptions { PropertyNameCaseInsensitive = true, WriteIndented = true };
var cases = JsonSerializer.Deserialize<NativeCase[]>(File.ReadAllText(Path.Combine(fixture, "cases.json")), settings)!;
var results = new List<object>();
Directory.CreateDirectory(Path.Combine(fixture, "oracles"));
foreach (var item in cases)
{
    var outputs = new List<byte[]>();
    foreach (var (side, files) in new[] { ("files", item.Files), ("literalFiles", item.LiteralFiles) })
    {
        var temporary = Path.Combine(Path.GetTempPath(), "native-values-" + Guid.NewGuid());
        try
        {
            foreach (var (path, text) in files)
            {
                var target = Path.Combine(temporary, path);
                Directory.CreateDirectory(Path.GetDirectoryName(target)!);
                File.WriteAllText(target, text);
            }
            var output = Path.Combine(temporary, "native.L5X");
            var options = L5xSerializationOptions.LoadFromExplodedDir(temporary)!;
            L5xImploder.Implode(output, L5xDefaultConfig.DefaultConfig, PersistenceServiceFactory.Create(options, temporary));
            var bytes = File.ReadAllBytes(output);
            outputs.Add(bytes);
            results.Add(new { id = item.Id, side, sha256 = Convert.ToHexStringLower(SHA256.HashData(bytes)) });
        }
        finally { if (Directory.Exists(temporary)) Directory.Delete(temporary, true); }
    }
    if (!outputs[0].SequenceEqual(outputs[1])) throw new InvalidOperationException($"Equivalent XML produced different native bytes: {item.Id}");
    File.WriteAllBytes(Path.Combine(fixture, "oracles", item.Id + ".L5X"), outputs[0]);
}
File.WriteAllText(Path.Combine(fixture, "oracles", "native-results.json"), JsonSerializer.Serialize(new { producerSha256, results }, settings) + "\n");
Console.WriteLine($"Generated {results.Count} native sides; {cases.Length} equivalent pairs have identical native bytes.");
record NativeCase(string Id, Dictionary<string, string> Files, Dictionary<string, string> LiteralFiles);
