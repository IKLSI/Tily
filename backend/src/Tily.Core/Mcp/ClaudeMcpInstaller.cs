using System.Text.Json.Nodes;
using Tily.Core.Agents;

namespace Tily.Core.Mcp;

public sealed record ClaudeMcpStatusModel(string ConfigFile, bool Installed, string? Command);

public sealed class ClaudeMcpInstaller
{
    public const string ServerName = "tily";
    private const string ServersKey = "mcpServers";

    public ClaudeMcpInstaller(string executablePath, string? configFile = null)
    {
        ExecutablePath = executablePath;
        ConfigFile = configFile ?? Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile), ".claude.json");
    }

    public static ClaudeMcpInstaller Default() => new(McpExecutable.DefaultPath());

    public string ExecutablePath { get; }

    public string ConfigFile { get; }

    public ClaudeMcpStatusModel Status()
    {
        var entry = EntryOf(ClaudeJsonFile.Read(ConfigFile));
        return entry is not null && IsTilyEntry(entry)
            ? new ClaudeMcpStatusModel(ConfigFile, true, AgentHookInput.Text(entry["command"]))
            : new ClaudeMcpStatusModel(ConfigFile, false, null);
    }

    public ClaudeMcpStatusModel Install()
    {
        var root = ClaudeJsonFile.Read(ConfigFile);
        var entry = EntryOf(root);
        if (entry is not null && !IsTilyEntry(entry))
        {
            throw new InvalidOperationException($"Un serveur MCP « {ServerName} » qui n’est pas celui de Tily existe déjà dans {ConfigFile} : retirez-le ou renommez-le d’abord.");
        }

        var servers = root[ServersKey] as JsonObject ?? new JsonObject();
        root[ServersKey] = servers;
        servers[ServerName] = new JsonObject
        {
            ["type"] = "stdio",
            ["command"] = ExecutablePath,
            ["args"] = new JsonArray(),
            ["env"] = new JsonObject()
        };
        ClaudeJsonFile.Write(ConfigFile, root);
        return new ClaudeMcpStatusModel(ConfigFile, true, ExecutablePath);
    }

    public ClaudeMcpStatusModel Remove()
    {
        RemoveIfPresent();
        return new ClaudeMcpStatusModel(ConfigFile, false, null);
    }

    public bool RemoveIfPresent()
    {
        var root = ClaudeJsonFile.Read(ConfigFile);
        var entry = EntryOf(root);
        if (entry is null || !IsTilyEntry(entry))
        {
            return false;
        }

        ((JsonObject)root[ServersKey]!).Remove(ServerName);
        ClaudeJsonFile.Write(ConfigFile, root);
        return true;
    }

    private static JsonObject? EntryOf(JsonObject root) =>
        (root[ServersKey] as JsonObject)?[ServerName] as JsonObject;

    private static bool IsTilyEntry(JsonObject entry) =>
        AgentHookInput.Text(entry["command"]) is { } command && McpExecutable.IsCommand(command);
}
