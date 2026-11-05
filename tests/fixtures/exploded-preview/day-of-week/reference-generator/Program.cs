using L5xploderLib;
using L5xploderLib.Services;

if (args.Length != 1) throw new ArgumentException("Pass the absolute day-of-week fixture directory.");
foreach (var side in new[] { "previous", "current" })
{
    var preview = Path.Combine(args[0], side + ".preview");
    var options = L5xSerializationOptions.LoadFromExplodedDir(preview)
        ?? throw new InvalidDataException("Missing serialization options: " + preview);
    L5xImploder.Implode(Path.Combine(args[0], side + ".L5X"), L5xDefaultConfig.DefaultConfig,
        PersistenceServiceFactory.Create(options, preview));
    Console.WriteLine("Imploded " + side);
}
