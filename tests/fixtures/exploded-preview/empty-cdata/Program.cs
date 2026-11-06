using System.Text.Json;
using System.Security.Cryptography;
using L5xploderLib;
using L5xploderLib.Services;

if (args.Length != 1) throw new ArgumentException("Pass the absolute empty-cdata fixture directory.");
var producer = typeof(L5xImploder).Assembly.Location;
var producerSha256 = Convert.ToHexStringLower(SHA256.HashData(File.ReadAllBytes(producer)));
if (producerSha256 != "c451131d4b62d3d8e7b39c11e72ecbeee9424ef5c8ce32def46c85d589cc1a9c")
    throw new InvalidOperationException("The loaded native producer does not match the pinned fixture producer.");
Console.WriteLine("Loaded producer SHA256: " + producerSha256);
var fixture = Path.GetFullPath(args[0]);
var files = JsonSerializer.Deserialize<Dictionary<string, string>>(File.ReadAllText(Path.Combine(fixture, "source-files.json")))!;
var temporary = Path.Combine(Path.GetTempPath(), "empty-cdata-oracle-" + Guid.NewGuid());
try
{
    foreach (var (path, xml) in files)
    {
        var output = Path.Combine(temporary, path);
        Directory.CreateDirectory(Path.GetDirectoryName(output)!);
        File.WriteAllText(output, xml);
    }
    var options = L5xSerializationOptions.LoadFromExplodedDir(temporary)!;
    L5xImploder.Implode(Path.Combine(fixture, "reference.L5X"), L5xDefaultConfig.DefaultConfig,
        PersistenceServiceFactory.Create(options, temporary));
}
finally { if (Directory.Exists(temporary)) Directory.Delete(temporary, true); }
