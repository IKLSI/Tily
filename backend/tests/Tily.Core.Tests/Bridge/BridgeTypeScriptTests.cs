using Tily.Host.Bridge;
using Xunit;

namespace Tily.Core.Tests.Bridge;

public sealed class BridgeTypeScriptTests
{
    private const string UpdateVariable = "TILY_UPDATE_BRIDGE_TYPES";
    private static readonly string[] GeneratedFolder = ["desktop", "renderer", "src", "bridge", "generated"];

    private static readonly Dictionary<string, Type> WebCommands = new()
    {
        ["GeneratedBridgeCommand"] = typeof(BridgeCommandModel),
        ["GeneratedSessionSaveCommand"] = typeof(SessionSaveCommandModel),
        ["GeneratedTextSaveCommand"] = typeof(TextSaveCommandModel),
        ["GeneratedBrowserCommand"] = typeof(HostBridge).Assembly.GetType("Tily.Host.Bridge.BrowserCommandModel", true)!,
    };

    [Fact]
    public void Generate_WhenHostMessagesChange_ThenTypeScriptMirrorIsUpToDate()
    {
        AssertUpToDate("hostMessages.ts", new BridgeTypeScriptGenerator(HostBridge.JsonOptions).Generate(BridgeMessageJsonTests.MessageTypes));
    }

    [Fact]
    public void GenerateCommands_WhenWebCommandModelsChange_ThenTypeScriptMirrorIsUpToDate()
    {
        AssertUpToDate("webCommands.ts", new BridgeTypeScriptGenerator(HostBridge.JsonOptions).GenerateCommands(WebCommands));
    }

    private static void AssertUpToDate(string fileName, string generated)
    {
        var path = Path.Combine([RepositoryRoot(), .. GeneratedFolder, fileName]);
        if (Environment.GetEnvironmentVariable(UpdateVariable) == "1")
        {
            Directory.CreateDirectory(Path.GetDirectoryName(path)!);
            File.WriteAllText(path, generated);
        }

        var current = File.Exists(path) ? File.ReadAllText(path).ReplaceLineEndings("\n") : string.Empty;

        Assert.True(current == generated, $"{path} ne correspond plus aux modèles C# : relancer ce test avec {UpdateVariable}=1 puis vérifier pnpm build.");
    }

    [Fact]
    public void TypeLiteralOf_WhenTypeIsComputed_ThenReturnsLiteral()
    {
        Assert.Equal("worktrees.planned", BridgeTypeScriptGenerator.TypeLiteralOf(typeof(WorktreesPlannedMessage)));
    }

    [Fact]
    public void TypeLiteralOf_WhenTypeIsConstructorParameter_ThenReturnsNull()
    {
        Assert.Null(BridgeTypeScriptGenerator.TypeLiteralOf(typeof(RequestFailedMessage)));
    }

    private static string RepositoryRoot()
    {
        for (var directory = new DirectoryInfo(AppContext.BaseDirectory); directory is not null; directory = directory.Parent)
        {
            if (Directory.Exists(Path.Combine(directory.FullName, "desktop", "renderer")) && Directory.Exists(Path.Combine(directory.FullName, "backend")))
            {
                return directory.FullName;
            }
        }

        throw new DirectoryNotFoundException("Racine du dépôt introuvable depuis le dossier des tests.");
    }
}
