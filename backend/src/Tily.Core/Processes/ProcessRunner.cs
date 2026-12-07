using System.Diagnostics;
using System.Text;

namespace Tily.Core.Processes;

public sealed record ProcessRequestModel(
    string Executable,
    IEnumerable<string> Arguments,
    TimeSpan Timeout,
    string? WorkingDirectory = null,
    IReadOnlyDictionary<string, string?>? Environment = null,
    string? Input = null,
    Encoding? Encoding = null,
    Stream? OutputDestination = null,
    Func<TextReader, Task<string>>? ErrorReader = null);

public sealed record ProcessOutputModel(int ExitCode, string Output, string Error, bool TimedOut)
{
    public static readonly ProcessOutputModel Expired = new(-1, string.Empty, string.Empty, true);
}

public static class ProcessRunner
{
    private static readonly TimeSpan StreamDrainTimeout = TimeSpan.FromSeconds(2);

    public static ProcessOutputModel Run(ProcessRequestModel request)
    {
        using var process = new Process { StartInfo = StartInfo(request) };
        process.Start();
        var streams = StartStreams(process, request);
        if (!process.WaitForExit(request.Timeout))
        {
            process.Kill(true);
            return ProcessOutputModel.Expired;
        }

        var drained = Task.WhenAny(streams.All, Task.Delay(StreamDrainTimeout)).GetAwaiter().GetResult() == streams.All;
        return Collected(process, streams, drained);
    }

    public static async Task<ProcessOutputModel> RunAsync(ProcessRequestModel request)
    {
        using var process = new Process { StartInfo = StartInfo(request) };
        process.Start();
        var streams = StartStreams(process, request);
        using (var timeout = new CancellationTokenSource(request.Timeout))
        {
            try
            {
                await process.WaitForExitAsync(timeout.Token).ConfigureAwait(false);
            }
            catch (OperationCanceledException)
            {
                process.Kill(true);
                return ProcessOutputModel.Expired;
            }
        }

        var drained = await Task.WhenAny(streams.All, Task.Delay(StreamDrainTimeout)).ConfigureAwait(false) == streams.All;
        return Collected(process, streams, drained);
    }

    private static ProcessStreamsModel StartStreams(Process process, ProcessRequestModel request)
    {
        var output = request.OutputDestination is null ? process.StandardOutput.ReadToEndAsync() : CopyOutputAsync(process, request.OutputDestination);
        var error = request.ErrorReader is { } readError ? readError(process.StandardError) : process.StandardError.ReadToEndAsync();
        var input = WriteInputAsync(process, request.Input);
        return new ProcessStreamsModel(output, error, Task.WhenAll(output, error, input));
    }

    private static ProcessOutputModel Collected(Process process, ProcessStreamsModel streams, bool drained) =>
        drained
            ? new ProcessOutputModel(process.ExitCode, streams.Output.GetAwaiter().GetResult(), streams.Error.GetAwaiter().GetResult(), false)
            : new ProcessOutputModel(process.ExitCode, CompletedText(streams.Output), CompletedText(streams.Error), false);

    private static string CompletedText(Task<string> reading) =>
        reading.IsCompletedSuccessfully ? reading.Result : string.Empty;

    private static ProcessStartInfo StartInfo(ProcessRequestModel request)
    {
        var info = new ProcessStartInfo(request.Executable)
        {
            UseShellExecute = false,
            CreateNoWindow = true,
            RedirectStandardInput = true,
            RedirectStandardOutput = true,
            RedirectStandardError = true
        };
        if (request.WorkingDirectory is not null)
        {
            info.WorkingDirectory = request.WorkingDirectory;
        }

        if (request.Encoding is not null)
        {
            info.StandardInputEncoding = request.Encoding;
            info.StandardOutputEncoding = request.Encoding;
            info.StandardErrorEncoding = request.Encoding;
        }

        foreach (var argument in request.Arguments)
        {
            info.ArgumentList.Add(argument);
        }

        foreach (var (name, value) in request.Environment ?? new Dictionary<string, string?>())
        {
            info.Environment[name] = value;
        }

        return info;
    }

    private static async Task<string> CopyOutputAsync(Process process, Stream destination)
    {
        await process.StandardOutput.BaseStream.CopyToAsync(destination).ConfigureAwait(false);
        return string.Empty;
    }

    private static async Task WriteInputAsync(Process process, string? input)
    {
        try
        {
            if (input is not null)
            {
                await process.StandardInput.WriteAsync(input).ConfigureAwait(false);
            }

            process.StandardInput.Close();
        }
        catch (Exception exception) when (exception is IOException or ObjectDisposedException)
        {
        }
    }

    private sealed record ProcessStreamsModel(Task<string> Output, Task<string> Error, Task All);
}
