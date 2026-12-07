using System.Text;
using Tily.Core.Context;
using Tily.Core.Processes;

namespace Tily.Core.Forge;

public interface IForgeCommandRunner
{
    ForgeOutputModel Run(ForgeKind kind, string directory, IReadOnlyList<string> arguments, string? input = null);
}

public sealed class ForgeCliRunner : IForgeCommandRunner
{
    private static readonly TimeSpan Timeout = TimeSpan.FromSeconds(20);
    private static readonly UTF8Encoding Utf8 = new(false);

    public static string CliName(ForgeKind kind) => kind == ForgeKind.GitHub ? "gh" : "glab";

    private static readonly IReadOnlyDictionary<string, string?> QuietEnvironment = new Dictionary<string, string?>
    {
        ["NO_COLOR"] = "1",
        ["CLICOLOR"] = "0",
        ["GH_PROMPT_DISABLED"] = "1",
        ["GH_NO_UPDATE_NOTIFIER"] = "1",
        ["NO_PROMPT"] = "1",
        ["GLAB_CHECK_UPDATE"] = "false"
    };

    public ForgeOutputModel Run(ForgeKind kind, string directory, IReadOnlyList<string> arguments, string? input = null)
    {
        var executable = Locate(kind) ?? throw new ForgeException(MissingCli(kind));
        if (!Directory.Exists(directory))
        {
            throw new ForgeException($"Dossier introuvable : {directory}");
        }

        var result = ProcessRunner.Run(new ProcessRequestModel(executable, arguments, Timeout, directory, QuietEnvironment, input, Encoding: Utf8));
        if (result.TimedOut)
        {
            throw new ForgeException($"« {CliName(kind)} » ne répond pas après {Timeout.TotalSeconds:0} s : commande arrêtée.");
        }

        return new ForgeOutputModel(result.ExitCode, result.Output, result.Error);
    }

    private static string? Locate(ForgeKind kind) => CommandLocator.Find(CliName(kind));

    private static string MissingCli(ForgeKind kind) => kind == ForgeKind.GitHub
        ? "GitHub CLI (gh) est introuvable : installez-le (brew install gh), puis lancez « gh auth login » dans un terminal."
        : "GitLab CLI (glab) est introuvable : installez-le (brew install glab), puis lancez « glab auth login » dans un terminal.";
}
