using System.Runtime.CompilerServices;
using Xunit;

namespace Tily.Core.Tests.TestSupport;

public sealed class MacFactAttribute : FactAttribute
{
    public const string SkipReason = "Réservé à macOS : PTY, libproc, chemins POSIX, modes de fichier Unix ou outils installés sur un Mac.";

    public MacFactAttribute([CallerFilePath] string? sourceFilePath = null, [CallerLineNumber] int sourceLineNumber = -1)
        : base(sourceFilePath, sourceLineNumber)
    {
        if (!OperatingSystem.IsMacOS())
        {
            Skip = SkipReason;
        }
    }
}
