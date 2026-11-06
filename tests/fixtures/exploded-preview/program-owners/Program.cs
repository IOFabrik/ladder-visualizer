using System.Text.Json;
using L5xploderLib;
using L5xploderLib.Services;

if (args.Length != 1) throw new ArgumentException("Pass the absolute program-owners fixture directory.");
var fixture = Path.GetFullPath(args[0]);
var files = JsonSerializer.Deserialize<Dictionary<string, string>>(File.ReadAllText(Path.Combine(fixture, "source-files.json")))!;
var temporary = Path.Combine(Path.GetTempPath(), "program-oracle-" + Guid.NewGuid());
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
