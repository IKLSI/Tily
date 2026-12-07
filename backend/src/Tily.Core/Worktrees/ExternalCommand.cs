using System.ComponentModel;
using System.Text;
using Tily.Core.Git;
using Tily.Core.Processes;

namespace Tily.Core.Worktrees;

public sealed record ExternalOutputModel(int ExitCode, string Output, string Error)
{
    public bool Succeeded => ExitCode == 0;

    public string Details => GitText.JoinFilled(Output, Error);
}

public static class ExternalCommand
{
    public static readonly TimeSpan QuickTimeout = TimeSpan.FromSeconds(15);
    public static readonly TimeSpan LongTimeout = TimeSpan.FromMinutes(10);

    private static readonly UTF8Encoding Utf8 = new(false);

    public static ExternalOutputModel Run(string executable, IEnumerable<string> arguments, string? input = null, IReadOnlyDictionary<string, string>? environment = null, TimeSpan? timeout = null)
    {
        var limit = timeout ?? QuickTimeout;
        var request = new ProcessRequestModel(
            Tily.Core.Context.CommandLocator.Find(executable) ?? executable,
            arguments,
            limit,
            Environment: environment?.ToDictionary(pair => pair.Key, pair => (string?)pair.Value),
            Input: input,
            Encoding: Utf8);
        try
        {
            var result = ProcessRunner.Run(request);
            if (result.TimedOut)
            {
                throw new WorktreeException($"{executable} ne répond plus après {DurationText(limit)} : commande arrêtée.", WorktreeSteps.Database);
            }

            return new ExternalOutputModel(result.ExitCode, Normalized(result.Output), Normalized(result.Error));
        }
        catch (Win32Exception)
        {
            throw new WorktreeException($"{executable} est introuvable : installez-le ou ajoutez-le au PATH.", WorktreeSteps.Database);
        }
    }

    public static string DurationText(TimeSpan duration) =>
        duration >= TimeSpan.FromMinutes(1) ? $"{duration.TotalMinutes:0} minutes" : $"{duration.TotalSeconds:0} secondes";

    private static string Normalized(string text) => text.Replace("\r\n", "\n").Trim();
}
